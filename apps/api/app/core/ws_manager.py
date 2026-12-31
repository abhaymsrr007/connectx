from fastapi import WebSocket, WebSocketDisconnect
from starlette.websockets import WebSocketState

from app.core.redis import set_user_offline, set_user_online


class ConnectionManager:
    def __init__(self) -> None:
        self.active_connections: dict[str, set[WebSocket]] = {}

    async def connect(self, user_id: str, websocket: WebSocket) -> None:
        await websocket.accept()
        connections = self.active_connections.setdefault(user_id, set())
        is_first_tab = len(connections) == 0
        connections.add(websocket)

        if is_first_tab:
            await set_user_online(user_id)
            await self.broadcast(
                {"type": "presence", "user_id": user_id, "status": "online"}
            )

    async def disconnect(self, user_id: str, websocket: WebSocket) -> bool:
        connections = self.active_connections.get(user_id)
        if not connections:
            return True

        connections.discard(websocket)
        if len(connections) == 0:
            self.active_connections.pop(user_id, None)
            await set_user_offline(user_id)
            await self.broadcast(
                {"type": "presence", "user_id": user_id, "status": "offline"}
            )
            return True  # Last tab closed

        return False  # User still has other open tabs

    async def send_personal_message(self, user_id: str, message: dict) -> bool:
        connections = list(self.active_connections.get(user_id, ()))
        if not connections:
            return False

        sent = False
        dead_sockets: list[WebSocket] = []

        for ws in connections:
            if ws.client_state != WebSocketState.CONNECTED:
                dead_sockets.append(ws)
                continue
            try:
                await ws.send_json(message)
                sent = True
            except (WebSocketDisconnect, RuntimeError):
                dead_sockets.append(ws)

        for ws in dead_sockets:
            await self.disconnect(user_id, ws)

        return sent

    async def broadcast(self, message: dict) -> None:
        dead_sockets: list[tuple[str, WebSocket]] = []

        for user_id, connections in list(self.active_connections.items()):
            for ws in list(connections):
                if ws.client_state != WebSocketState.CONNECTED:
                    dead_sockets.append((user_id, ws))
                    continue
                try:
                    await ws.send_json(message)
                except (WebSocketDisconnect, RuntimeError):
                    dead_sockets.append((user_id, ws))

        for user_id, ws in dead_sockets:
            await self.disconnect(user_id, ws)


ws_manager = ConnectionManager()