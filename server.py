"""
Parlor Server — Voice assistant pipeline:
  Audio (WAV) -> faster-whisper (STT) -> llama.cpp (LLM) -> Kokoro TTS (via tts.py) -> Stream back
"""
import asyncio
import base64
import json
import os
import re
import tempfile
from pathlib import Path

import httpx
import numpy as np
import uvicorn
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.responses import HTMLResponse
from faster_whisper import WhisperModel
import tts as tts_module  # tts.py — unified Kokoro backend (ONNX on Windows)

# ─────────────────────────────────────────
# Configuration
# ─────────────────────────────────────────
LLAMA_API_URL = os.environ.get("LLAMA_API_URL", "http://localhost:8080/completion")
WHISPER_MODEL = os.environ.get("WHISPER_MODEL", "small.en")  # tiny.en / base.en / small.en
SAMPLE_RATE   = 24000  # Kokoro outputs 24 kHz

# Gemma chat template
def build_prompt(history: list[dict], user_text: str) -> str:
    prompt = ""
    for turn in history:
        prompt += f"<start_of_turn>{turn['role']}\n{turn['content']}<end_of_turn>\n"
    prompt += f"<start_of_turn>user\n{user_text}\n** '@@332',response: <use_map>from<N25>to<N62>**<end_of_turn>\n<start_of_turn>model\n"
    return prompt

# Split into sentences for sentence-by-sentence TTS streaming
SENTENCE_RE = re.compile(r'(?<=[.!?])\s+')

def split_sentences(text: str) -> list[str]:
    parts = SENTENCE_RE.split(text.strip())
    return [s.strip() for s in parts if s.strip()]

# ─────────────────────────────────────────
# Global model handles (loaded at startup)
# ─────────────────────────────────────────
whisper_model: WhisperModel | None = None
tts_backend:   tts_module.TTSBackend | None = None

def load_models():
    global whisper_model, tts_backend
    print(f"[startup] Loading Whisper ({WHISPER_MODEL})...")
    whisper_model = WhisperModel(WHISPER_MODEL, device="cpu", compute_type="int8")
    print("[startup] Whisper ready.")

    print("[startup] Loading Kokoro TTS (via tts.py)...")
    tts_backend = tts_module.load()
    print(f"[startup] TTS ready (sample_rate={tts_backend.sample_rate}).")

# ─────────────────────────────────────────
# FastAPI app
# ─────────────────────────────────────────
app = FastAPI()

@app.on_event("startup")
async def startup():
    # Run blocking model loading in a thread so it doesn't block the event loop
    await asyncio.to_thread(load_models)

@app.get("/")
async def root():
    client_path = Path("webapp/client.html")
    if client_path.exists():
        return HTMLResponse(content=client_path.read_text(encoding='utf-8'))
    return {"error": "webapp/client.html not found"}

# ─────────────────────────────────────────
# Helpers
# ─────────────────────────────────────────
async def transcribe(audio_base64: str) -> str:
    """Decode base64 audio (webm from MediaRecorder), transcribe with faster-whisper."""
    audio_bytes = base64.b64decode(audio_base64)
    with tempfile.NamedTemporaryFile(suffix=".webm", delete=False) as f:
        f.write(audio_bytes)
        tmp_path = f.name
    try:
        segments, _ = await asyncio.to_thread(
            whisper_model.transcribe, tmp_path, language="en"
        )
        text = " ".join(seg.text for seg in segments).strip()
    finally:
        os.unlink(tmp_path)
    return text

async def stream_llm_to_ws(prompt: str, ws: WebSocket) -> str:
    """Stream tokens from llama.cpp to the WebSocket client token-by-token.
    Returns the full assembled text for TTS after streaming finishes."""
    payload = {
        "prompt": prompt,
        "n_predict": 256,
        "stop": ["<end_of_turn>", "<start_of_turn>"],
        "temperature": 0.7,
        "stream": True,
    }

    full_text = ""
    async with httpx.AsyncClient(timeout=60.0) as client:
        async with client.stream("POST", LLAMA_API_URL, json=payload) as resp:
            resp.raise_for_status()
            async for line in resp.aiter_lines():
                if not line.startswith("data: "):
                    continue
                raw = line[6:]
                if raw.strip() == "[DONE]":
                    break
                try:
                    chunk = json.loads(raw).get("content", "")
                    if chunk:
                        full_text += chunk
                        await ws.send_text(json.dumps({
                            "type": "text_chunk",
                            "chunk": chunk,
                        }))
                except (json.JSONDecodeError, KeyError):
                    continue

    return full_text.strip()

def generate_audio(text: str) -> np.ndarray:
    """Generate full audio for text using the loaded tts_backend."""
    # tts_backend.generate() returns float32 np.ndarray at 24 kuaHz
    return tts_backend.generate(text)

# ─────────────────────────────────────────
# WebSocket endpoint
# ─────────────────────────────────────────
@app.websocket("/ws")
async def websocket_endpoint(ws: WebSocket):
    await ws.accept()
    print("[ws] Client connected")

    conversation_history: list[dict] = []

    try:
        while True:
            raw = await ws.receive_text()
            msg = json.loads(raw)

            # ── 1. Get user text (from typed text OR transcribed audio) ──
            if msg.get("audio"):
                is_voice_input = True
                print("[stt] Transcribing audio...")
                t0 = asyncio.get_event_loop().time()
                user_text = await transcribe(msg["audio"])
                stt_ms = int((asyncio.get_event_loop().time() - t0) * 1000)
                print(f"[stt] ({stt_ms}ms) → \"{user_text}\"")
            elif msg.get("text"):
                is_voice_input = False
                user_text = msg["text"].strip()
            else:
                continue

            if not user_text:
                print("[ws] Empty input, skipping")
                continue

            # ── 2. Stream LLM response token-by-token ──
            print(f"[llm] Streaming from llama.cpp: \"{user_text}\"")
            t0 = asyncio.get_event_loop().time()
            prompt = build_prompt(conversation_history, user_text)

            # Signal the client a new assistant message is starting
            await ws.send_text(json.dumps({
                "type":          "text_start",
                "transcription": user_text,
            }))

            ai_text = await stream_llm_to_ws(prompt, ws)
            llm_ms = int((asyncio.get_event_loop().time() - t0) * 1000)
            print(f"[llm] ({llm_ms}ms) full response: \"{ai_text}\"")

            # Signal end of text stream
            await ws.send_text(json.dumps({
                "type":   "text_done",
                "llm_ms": llm_ms,
            }))

            # Update conversation history
            conversation_history.append({"role": "user",      "content": user_text})
            conversation_history.append({"role": "assistant", "content": ai_text})

            # ── 3. TTS: only for voice input ──
            if is_voice_input and tts_backend:
                print("[tts] Generating speech...")
                await ws.send_text(json.dumps({
                    "type":        "audio_start",
                    "sample_rate": tts_backend.sample_rate,
                }))

                t0 = asyncio.get_event_loop().time()
                pcm = await asyncio.to_thread(tts_backend.generate, ai_text)
                tts_ms = int((asyncio.get_event_loop().time() - t0) * 1000)

                pcm_int16 = (pcm * 32767).clip(-32768, 32767).astype(np.int16)
                await ws.send_text(json.dumps({
                    "type":  "audio_chunk",
                    "index": 0,
                    "audio": base64.b64encode(pcm_int16.tobytes()).decode(),
                }))

                print(f"[tts] ({tts_ms}ms)")
                await ws.send_text(json.dumps({"type": "audio_end", "tts_ms": tts_ms}))

    except WebSocketDisconnect:
        print("[ws] Client disconnected")
    except Exception as e:
        print(f"[ws] Error: {e}")
        import traceback; traceback.print_exc()

# ─────────────────────────────────────────
if __name__ == "__main__":
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run(app, host="0.0.0.0", port=port)
