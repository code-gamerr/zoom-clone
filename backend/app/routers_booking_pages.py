from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from .auth import current_user
from .availability import get_availability, upsert_availability
from .booking_pages import (
    booking_event_to_dict,
    booking_page_to_dict,
    cancel_event,
    checklist_for_user,
    create_event,
    create_page,
    delete_page,
    get_owned_event,
    get_owned_page,
    list_events,
    list_pages,
    public_profile,
    slug_from_name,
    update_page,
    upsert_checklist,
)
from .db import BookingPage, User, get_db
from .schemas import (
    AvailabilityPutIn,
    BookingChecklistIn,
    BookingEventCreateIn,
    BookingEventUpdateIn,
    BookingPageCreateIn,
    BookingPageUpdateIn,
)

router = APIRouter(prefix="/api/booking-pages", tags=["booking-pages"])


@router.get("")
def get_booking_pages(
    preferredName: str | None = Query(default=None, max_length=40),
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return {
        "items": list_pages(db, user, preferred_name=preferredName),
        "slug": slug_from_name(preferredName or user.display_name),
        "displayName": preferredName or user.display_name,
        "checklist": checklist_for_user(db, user),
    }


@router.post("", status_code=201)
def create_booking_page(
    body: BookingPageCreateIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    page = create_page(
        db,
        user,
        name=body.name,
        duration_mins=body.durationMins,
        kind=body.kind,
        color=body.color,
        enabled=body.enabled,
    )
    return {"bookingPage": booking_page_to_dict(page)}


@router.get("/checklist")
def get_checklist(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"done": checklist_for_user(db, user)}


@router.put("/checklist")
def put_checklist(
    body: BookingChecklistIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    return {"done": upsert_checklist(db, user, body.done)}


@router.get("/events")
def get_events(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"items": list_events(db, user)}


@router.get("/availability")
def get_availability_schedule(user: User = Depends(current_user), db: Session = Depends(get_db)):
    return {"schedule": get_availability(db, user)}


@router.put("/availability")
def put_availability_schedule(
    body: AvailabilityPutIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    schedule = upsert_availability(
        db,
        user,
        {
            "name": body.schedule.name,
            "timezone": body.schedule.timezone,
            "isDefault": body.schedule.isDefault,
            "days": {k: v.model_dump() for k, v in body.schedule.days.items()},
        },
    )
    return {"schedule": schedule}


@router.patch("/events/{event_id}")
def patch_booking_event(
    event_id: str,
    body: BookingEventUpdateIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    if body.status != "cancelled":
        raise HTTPException(
            status_code=400,
            detail={
                "code": "VALIDATION",
                "message": "Only status=cancelled is supported",
                "fields": {"status": "invalid"},
            },
        )
    event = get_owned_event(db, user, event_id)
    event = cancel_event(db, user, event)
    return {"event": booking_event_to_dict(event)}


@router.get("/public/{slug}")
def get_public_booking_pages(slug: str, db: Session = Depends(get_db)):
    profile = public_profile(db, slug)
    if not profile:
        raise HTTPException(
            status_code=404,
            detail={"code": "HOST_NOT_FOUND", "message": "Host not found"},
        )
    return profile


@router.post("/public/{slug}/{page_id}/book", status_code=201)
def book_public_slot(
    slug: str,
    page_id: str,
    body: BookingEventCreateIn,
    db: Session = Depends(get_db),
):
    profile = public_profile(db, slug)
    if not profile:
        raise HTTPException(
            status_code=404,
            detail={"code": "HOST_NOT_FOUND", "message": "Host not found"},
        )
    page_ids = {p["id"] for p in profile["pages"]}
    if page_id not in page_ids:
        raise HTTPException(
            status_code=404,
            detail={"code": "BOOKING_PAGE_NOT_FOUND", "message": "Booking page not found"},
        )

    page = db.get(BookingPage, page_id)
    if not page:
        raise HTTPException(
            status_code=404,
            detail={"code": "BOOKING_PAGE_NOT_FOUND", "message": "Booking page not found"},
        )
    event = create_event(
        db,
        page,
        invitee_name=body.inviteeName,
        invitee_email=body.inviteeEmail,
        starts_at=body.startsAt,
    )
    return {"event": booking_event_to_dict(event, page)}


@router.get("/{page_id}")
def get_booking_page(page_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    page = get_owned_page(db, user, page_id)
    return {"bookingPage": booking_page_to_dict(page)}


@router.patch("/{page_id}")
def patch_booking_page(
    page_id: str,
    body: BookingPageUpdateIn,
    user: User = Depends(current_user),
    db: Session = Depends(get_db),
):
    page = get_owned_page(db, user, page_id)
    page = update_page(
        db,
        page,
        name=body.name,
        duration_mins=body.durationMins,
        kind=body.kind,
        color=body.color,
        enabled=body.enabled,
        sort_order=body.sortOrder,
    )
    return {"bookingPage": booking_page_to_dict(page)}


@router.delete("/{page_id}")
def remove_booking_page(page_id: str, user: User = Depends(current_user), db: Session = Depends(get_db)):
    page = get_owned_page(db, user, page_id)
    delete_page(db, page)
    return {"ok": True}
