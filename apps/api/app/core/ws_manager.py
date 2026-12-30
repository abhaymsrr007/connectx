from fastapi import WebSocket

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
        connections = self.active_connections.get(user_id)
        if not connections:
            return False
        for ws in list(connections):
            await ws.send_json(message)
        return True

    async def broadcast(self, message: dict) -> None:
        for connections in list(self.active_connections.values()):
            for ws in list(connections):
                try:
                    await ws.send_json(message)
                except Exception:
                    pass


ws_manager = ConnectionManager()