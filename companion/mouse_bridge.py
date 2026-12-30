"""
GESTUREX – OS-Level Mouse Companion Bridge

Run this script locally to let the GESTUREX web studio control your actual
operating system mouse cursor via WebSocket (ws://127.0.0.1:8765).

Install dependencies:
    pip install -r companion/requirements.txt

Run:
    python companion/mouse_bridge.py

Safety: Move your physical mouse rapidly to the top-left corner of your screen
at any time to trigger PyAutoGUI's emergency fail-safe.
"""

import asyncio
import json
import pyautogui
import websockets

pyautogui.FAILSAFE = True
pyautogui.PAUSE = 0.0

SCREEN_W, SCREEN_H = pyautogui.size()


async def handle_client(websocket):
    print(f"[GESTUREX] Browser connected from {websocket.remote_address}")
    try:
        async for raw_message in websocket:
            try:
                data = json.loads(raw_message)
            except json.JSONDecodeError:
                continue

            msg_type = data.get("type")

            if msg_type == "move":
                nx = float(data.get("x", 0.5))
                ny = float(data.get("y", 0.5))
                tx = max(0, min(SCREEN_W - 1, int(nx * SCREEN_W)))
                ty = max(0, min(SCREEN_H - 1, int(ny * SCREEN_H)))
                pyautogui.moveTo(tx, ty, _pause=False)

            elif msg_type == "click":
                button = data.get("button", "left")
                if button in ("left", "right"):
                    pyautogui.click(button=button, _pause=False)

            elif msg_type == "doubleClick":
                pyautogui.doubleClick(_pause=False)

            elif msg_type == "dragStart":
                pyautogui.mouseDown(button="left", _pause=False)

            elif msg_type == "dragEnd":
                pyautogui.mouseUp(button="left", _pause=False)

            elif msg_type == "scroll":
                dy = int(data.get("dy", 0))
                if dy != 0:
                    pyautogui.scroll(dy, _pause=False)

    except websockets.exceptions.ConnectionClosed:
        print("[GESTUREX] Browser disconnected.")
    finally:
        # Safety release mouse button on disconnect
        try:
            pyautogui.mouseUp(button="left", _pause=False)
        except Exception:
            pass


async def main():
    host = "127.0.0.1"
    port = 8765
    print(f"[GESTUREX] OS Mouse Bridge listening on ws://{host}:{port}")
    print(f"[GESTUREX] Screen resolution: {SCREEN_W}x{SCREEN_H}")
    print("[GESTUREX] Press Ctrl+C to stop.")
    async with websockets.serve(handle_client, host, port):
        await asyncio.Future()


if __name__ == "__main__":
    try:
        asyncio.run(main())
    except KeyboardInterrupt:
        print("\n[GESTUREX] Bridge stopped.")
