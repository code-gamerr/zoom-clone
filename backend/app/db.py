from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy import (
    CheckConstraint,
    DateTime,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
    create_engine,
    event,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column, relationship, sessionmaker

from .config import settings


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def iso_utc(dt: datetime | None) -> str | None:
    if dt is None:
        return None
    if dt.tzinfo is None:
        dt = dt.replace(tzinfo=timezone.utc)
    return dt.astimezone(timezone.utc).strftime("%Y-%m-%dT%H:%M:%S.%f")[:-3] + "Z"


class Base(DeclarativeBase):
    pass


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    email: Mapped[str] = mapped_column(String(254), unique=True, nullable=False)
    display_name: Mapped[str] = mapped_column(String(40), nullable=False)
    password_hash: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    # 1 after first Scheduler seed so deleting all booking pages does not re-seed
    scheduler_seeded: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    sessions: Mapped[list[Session]] = relationship(back_populates="user")
    hosted_meetings: Mapped[list[Meeting]] = relationship(back_populates="host")


class Session(Base):
    __tablename__ = "sessions"

    id: Mapped[str] = mapped_column(String(64), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    expires_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    revoked_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    user: Mapped[User] = relationship(back_populates="sessions")


class Meeting(Base):
    __tablename__ = "meetings"
    __table_args__ = (
        CheckConstraint("status IN ('scheduled','live','ended')", name="ck_meeting_status"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    code: Mapped[str] = mapped_column(String(12), unique=True, nullable=False)
    title: Mapped[str] = mapped_column(String(120), nullable=False)
    description: Mapped[str | None] = mapped_column(Text, nullable=True)
    host_user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="live")
    locked: Mapped[bool] = mapped_column(Integer, nullable=False, default=0)  # 0/1 for SQLite
    scheduled_start_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    duration_minutes: Mapped[int | None] = mapped_column(Integer, nullable=True)
    invite_link: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    started_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    ended_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    host: Mapped[User] = relationship(back_populates="hosted_meetings")
    participants: Mapped[list[MeetingParticipant]] = relationship(
        back_populates="meeting", cascade="all, delete-orphan"
    )
    chat_messages: Mapped[list[ChatMessage]] = relationship(
        back_populates="meeting", cascade="all, delete-orphan"
    )


class MeetingParticipant(Base):
    __tablename__ = "meeting_participants"
    __table_args__ = (
        UniqueConstraint("meeting_id", "user_id", name="uq_meeting_user"),
        CheckConstraint("role IN ('host','participant')", name="ck_participant_role"),
    )

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    meeting_id: Mapped[int] = mapped_column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False)
    role: Mapped[str] = mapped_column(String(16), nullable=False, default="participant")
    display_name_override: Mapped[str | None] = mapped_column(String(40), nullable=True)
    joined_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    left_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)

    meeting: Mapped[Meeting] = relationship(back_populates="participants")
    user: Mapped[User] = relationship()


class ChatMessage(Base):
    __tablename__ = "chat_messages"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    meeting_id: Mapped[int] = mapped_column(ForeignKey("meetings.id", ondelete="CASCADE"), nullable=False)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id"), nullable=False)
    body: Mapped[str] = mapped_column(Text, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    meeting: Mapped[Meeting] = relationship(back_populates="chat_messages")
    user: Mapped[User] = relationship()


BOOKING_KINDS = (
    "one-to-one",
    "any-host",
    "all-hosts",
    "one-to-many",
    "one-off",
    "poll",
)


class BookingPage(Base):
    __tablename__ = "booking_pages"
    __table_args__ = (
        CheckConstraint(
            "kind IN ('one-to-one','any-host','all-hosts','one-to-many','one-off','poll')",
            name="ck_booking_page_kind",
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    name: Mapped[str] = mapped_column(String(120), nullable=False)
    duration_mins: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    kind: Mapped[str] = mapped_column(String(24), nullable=False, default="one-to-one")
    color: Mapped[str] = mapped_column(String(16), nullable=False, default="#0099ff")
    enabled: Mapped[bool] = mapped_column(Integer, nullable=False, default=1)
    sort_order: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship()
    events: Mapped[list["BookingEvent"]] = relationship(
        back_populates="booking_page", cascade="all, delete-orphan"
    )


class BookingChecklist(Base):
    __tablename__ = "booking_checklist"
    __table_args__ = (UniqueConstraint("user_id", "step_id", name="uq_booking_checklist_step"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    step_id: Mapped[str] = mapped_column(String(40), nullable=False)
    done: Mapped[bool] = mapped_column(Integer, nullable=False, default=0)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship()


class BookingEvent(Base):
    __tablename__ = "booking_events"
    __table_args__ = (
        CheckConstraint(
            "status IN ('scheduled','cancelled','completed')",
            name="ck_booking_event_status",
        ),
    )

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    booking_page_id: Mapped[str] = mapped_column(
        ForeignKey("booking_pages.id", ondelete="CASCADE"), nullable=False, index=True
    )
    host_user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, index=True)
    meeting_id: Mapped[int | None] = mapped_column(
        ForeignKey("meetings.id", ondelete="SET NULL"), nullable=True, index=True
    )
    invitee_name: Mapped[str] = mapped_column(String(80), nullable=False)
    invitee_email: Mapped[str | None] = mapped_column(String(254), nullable=True)
    starts_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    status: Mapped[str] = mapped_column(String(16), nullable=False, default="scheduled")
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    booking_page: Mapped[BookingPage] = relationship(back_populates="events")
    host: Mapped[User] = relationship()
    meeting: Mapped[Meeting | None] = relationship()


class AvailabilitySchedule(Base):
    __tablename__ = "availability_schedules"

    id: Mapped[str] = mapped_column(String(40), primary_key=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.id", ondelete="CASCADE"), nullable=False, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(80), nullable=False, default="My Availability")
    timezone: Mapped[str] = mapped_column(String(64), nullable=False, default="Asia/Kolkata")
    is_default: Mapped[int] = mapped_column(Integer, nullable=False, default=1)
    days_json: Mapped[str] = mapped_column(Text, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)

    user: Mapped[User] = relationship()


engine = create_engine(
    settings.database_url,
    connect_args={"check_same_thread": False},
)


@event.listens_for(engine, "connect")
def _set_sqlite_pragma(dbapi_connection, _connection_record) -> None:
    cursor = dbapi_connection.cursor()
    cursor.execute("PRAGMA foreign_keys=ON")
    cursor.close()


SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False)


def init_db() -> None:
    Base.metadata.create_all(bind=engine)
    # Lightweight migration for existing SQLite files
    with engine.connect() as conn:
        meeting_cols = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(meetings)").fetchall()}
        if "locked" not in meeting_cols:
            conn.exec_driver_sql("ALTER TABLE meetings ADD COLUMN locked INTEGER NOT NULL DEFAULT 0")
            conn.commit()

        user_cols = {row[1] for row in conn.exec_driver_sql("PRAGMA table_info(users)").fetchall()}
        if "scheduler_seeded" not in user_cols:
            conn.exec_driver_sql(
                "ALTER TABLE users ADD COLUMN scheduler_seeded INTEGER NOT NULL DEFAULT 0"
            )
            conn.commit()

        event_cols = {
            row[1] for row in conn.exec_driver_sql("PRAGMA table_info(booking_events)").fetchall()
        }
        if event_cols and "meeting_id" not in event_cols:
            conn.exec_driver_sql("ALTER TABLE booking_events ADD COLUMN meeting_id INTEGER")
            conn.commit()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
