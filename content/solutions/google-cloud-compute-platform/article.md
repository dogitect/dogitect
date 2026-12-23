---
title: Elastic Application Hosting
updated: 2026-12-23
subtitle: Lightweight, scalable infrastructure on Google Cloud.
description: A cloud architecture designed for flexible application hosting, enabling workloads to scale computing resources on demand without relying on oversized dedicated servers.
imageAlt: Blue network cables run alongside rows of active servers in a data centre.
---

A ticket office opens registration for a popular event at noon. In the first few minutes, thousands of people browse the programme and try to reserve seats. By evening, only a handful are checking their bookings. The application needs room to grow during the rush and a way to release that capacity afterwards.

## Reference architecture

```mermaid Cloud Run serves visitors and staff, reads event images from Cloud Storage and records reservations in Cloud SQL
flowchart TD
    A["`**Visitors**
Browse events and
reserve seats`"]
    B["`**Box office**
Check bookings and
release seats`"]
    C["`**Cloud Run**
Scale the booking service
with demand`"]
    D["`**Cloud Storage**
Event posters and
venue maps`"]
    E["`**Cloud SQL**
Seat holds and
confirmed bookings`"]

    A --> C
    B --> C
    C --> D
    C --> E

    classDef focus fill:#0e0e10,stroke:#8ab4f8,color:#8ab4f8
    class C focus
```

The booking service runs in containers on Google Cloud. [Cloud Run autoscaling](https://docs.cloud.google.com/run/docs/about-instance-autoscaling) adjusts the number of instances as request concurrency and CPU use change. Each instance can serve any visitor because bookings and files live outside the container.

## Keep a seat reserved across requests

A visitor chooses a seat and gets a short hold while they pay. The service records the seat, expiry time and booking reference in Cloud SQL. A different instance can handle the next request and find the same hold.

Two people may select the last seat at once. A database transaction checks availability and records one hold. If a visitor retries after a timeout, the service uses the booking reference to return the existing result.

## Set a baseline for quiet hours

Allow the service to scale to zero overnight if visitors can tolerate a slower first request. Measure how long it takes to open the seating plan after an idle period and compare that with a request to a running instance.

If the delay matters on sale day, keep a small number of instances ready before tickets go live. Revisit that setting after the peak. The database and stored files still incur costs when the booking service is idle.

## Protect the database during a rush

Each new instance can open more database connections. If ten instances each use a pool of five connections, the service can occupy fifty connections before accounting for staff tools or maintenance.

Size the pools and set an instance limit together. Leave headroom for a deployment and monitor the time requests spend waiting for a connection. Raising the instance limit when the database is saturated can make that wait longer.

## Rehearse the opening minute

Replay a burst of visitors browsing, reserving and retrying at the same time. Track response times, failed reservations, active instances and database connections. Check that each seat has at most one confirmed booking.

Let the test run as traffic falls. Verify that unused instances wind down and that a visitor can still retrieve a booking. Compare the cost of the full event window with the cost of keeping peak capacity available all day.
