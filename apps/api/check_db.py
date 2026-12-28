
import asyncio
from sqlalchemy import text
from app.db.database import engine

async def main():
    try:
        async with engine.connect() as connection:
            result = await connection.execute(
                text("SELECT current_database(), current_user")
            )
            print("SUCCESS:", result.fetchone())

    except Exception as error:
        print("ERROR TYPE:", type(error).__name__)
        print("ERROR DETAILS:", str(error))

    finally:
        await engine.dispose()

asyncio.run(main())
