import redis.asyncio as redis

from app.core.config import settings

redis_client = redis.from_url(
    settings.REDIS_URL,
    encoding="utf-8",
    decode_responses=True,
)

ONLINE_USERS_KEY = "presence:online_users"


async def set_user_online(user_id: str) -> None:
    await redis_client.sadd(ONLINE_USERS_KEY, user_id)


async def set_user_offline(user_id: str) -> None:
    await redis_client.srem(ONLINE_USERS_KEY, user_id)


async def get_online_users() -> set[str]:
    return await redis_client.smembers(ONLINE_USERS_KEY)


async def is_user_online(user_id: str) -> bool:
    return bool(await redis_client.sismember(ONLINE_USERS_KEY, user_id))