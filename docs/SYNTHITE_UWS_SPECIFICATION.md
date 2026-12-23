# Synthite UWS — Application Architecture & Functional Specification

## 1. System Architecture & Deployment Model

- **On-Premises Local Server (Per Plant):** Each Synthite plant (e.g., Tastepark, Kolencherry, Telgi, Ongole, etc.) runs a local on-prem server and local database.
- **Cloud Application:** Periodically syncs listing details, transactions, and records from all plant local servers to the cloud over the internet.
- **Offline-First Operation:** All scanning images, weighment records, and gate events are stored locally first and synced to the cloud when connectivity is available.
- **Core Capabilities:** Truck & material weighment management with AI vision/OCR, QR slip generation & scanning, traffic signal/barrier control, weighbridge sensors, and fingerprint authentication.
- **Fully Configurable Plant Mechanisms:** Every plant's gate layout, weighment placement, entry types, tolerances, and rules must be configurable so new plants or logic changes can be added without rewriting core flows.

---

## 2. Configurable Entry Types (Cases)

Each plant can configure and enable/disable entry types:

| Entry Type | Bay & Time Allocation | Weighment Required | Notes |
| --- | --- | --- | --- |
| **Normal** | Yes | Yes | Full flow: Entry registration → Parking/Bay allocation → Weighment → Main Gate → Bay → Exit & Final Weighment |
| **No Allocation** | No | Yes | Skips parking & bay/time allocation; proceeds directly to weighment → Main Gate → Bay → Exit & Final Weighment |
| **No Weighment** | No | No | Direct entry into Main Gate with multiple invoices/company names; scanned & recorded on exit |
| **Courier** | No | No | Same workflow as *No Weighment*, labeled for parcels/couriers |

---

## 3. Plant Layouts & Configurability

### Plant 1 (Main Plant)
- Has a dedicated **Vehicle Entry Gate** before the **Main Gate** (Main Gate serves as entry/exit; no separate Vehicle Exit Gate).
- Weighbridge is located **between** the Vehicle Entry Gate and the Main Gate (outside the Main Gate).

### Plant 2
- **No separate Vehicle Entry Gate.**
- Weighment is located **inside** the Main Entry Gate.
- Direct weighment at Main Entry Gate; final weighment is also taken before exiting at the Main Exit Gate.
- Supports the same parking lot, allocation, micro-weighment, and re-entry logic.

### Weighment Machines
- Plants may have **one or multiple weighment machines**.
- No special branching logic per machine — record the **`machine_id`** that captured each reading.
- **All scanning images** (number plates, driver photos, invoices, foreign-object/cabin checks, micro-weighment photos) must be stored locally and synced to the cloud.

---

## 4. End-to-End Workflows

### A. Vehicle Entry Gate Registration (PWA App — Guard)
1. **Number Plate Scan:** Guard captures vehicle number plate via PWA camera → AI ANPR/OCR model extracts vehicle number.
   - *Fallback:* Manual entry allowed, **mandatory reason required**.
2. **Vehicle & Visit Details:**
   - Vehicle Type (from master table)
   - Vehicle Entry Reason (`Loading` / `Unloading`)
   - Entry Case (`Normal`, `No Allocation`, `No Weighment`, `Courier`)
3. **Driver Details & Lookup:**
   - Name, Phone Number, Driving License Number, Driver Photo, Local Driver flag (`Yes`/`No`).
   - Auto-check by **Vehicle Number** for previous visits → option to auto-populate previous driver details or enter new.
   - Even with a different vehicle number, guard can search by **Phone Number** or **License Number** to auto-populate driver details.
4. **Invoice Capture (AI OCR):**
   - Guard captures invoice image(s) → AI model extracts:
     - Inside company in that plant to visit
     - Material name
     - Quantity & unit
     - Bill image
     - Outside company name (required for *Unloading*; optional for *Loading*)
     - Optional comments
   - *(For No Weighment / Courier: multiple invoices and company names can be added.)*

### B. Parking Lot & Bay Allocation (Normal Case)
1. Registered vehicle waits in the **Parking Lot**.
2. **Bay Allocator** (via web/app login) assigns:
   - **Entry Time** (entry time only, no exit time)
   - **Bay** (plant location area)
   - **Special Micro-Weighment flag** (`Yes`/`No`)
   - *Conflict Visibility:* Allocator can see if another vehicle is already assigned to the same bay/time, with **no hard restriction** preventing assignment.
3. **Parking Lot TV Monitor:** Displays allocated time and bay for waiting drivers.

### C. Weighbridge Entry, Safety Checks & Initial Weighment
1. **Time Window Check:** At the weighment area, ANPR camera reads the number plate and checks allocation time against a configurable **`± tolerance`** window. *(Future logic to be defined for expired allocations.)*
2. **Traffic Signal & Barrier:** Validated time triggers **Green/Red** traffic signal and opens the barrier.
3. **Sensor Overlap Check:** Weighbridge sensors verify at least one sensor overlaps with the truck for an accurate reading.
4. **AI Safety & Compliance Checks:**
   - **Top Camera:** AI model verifies **no foreign object** on/around the vehicle.
   - **Cabin Camera:** AI model verifies **1 or fewer persons** in the cabin.
   - *Manual Override:* Guard can override if an AI model fails, **mandatory reason required**.
5. **Initial Weighment & QR Slip:**
   - Total weight is recorded with `machine_id`.
   - **QR Code Slip** is generated with a **unique transaction number**.

### D. Main Gate Entry & Bay Operations
1. **Main Gate Check:** PWA app scans number plate; verifies registration & time allocation (for Normal) before allowing entry into the plant.
2. **Bay Check-In:** Vehicle goes to assigned bay; bay user scans the **QR slip** with a QR scanner to load transaction details.
3. **Rejection Option:** Bay user can **reject** the material at any time (e.g., low quality) → all further processing stops and the vehicle exits through the Main Gate.
4. **Special Micro-Weighment (if enabled):**
   - Bay user authenticates via **Fingerprint** to initiate micro-weighment.
   - Masters: **Box/Container Master** (with tare weight) and **Pallet Type Master** (with tare weight).
   - Supports **multiple containers/pallets** and **"Add Another Weighment"** to add new containers/pallets.
   - **AI Anomaly & Direction Check:** Camera captures photo on each micro-weighment and monitors movement — boxes must move **to the right only**. Moving any box from the **left** of the micro-weighment machine triggers an error/alert; bay user must re-authenticate via **Fingerprint** to re-initiate from the last valid state (manual override available if AI fails).
   - **Tare & Variance Flagging:** Net item weight = total − (boxes + pallets tare). If calculated weight does not match invoice weight, **flag the transaction** (vehicle is still allowed to exit).
5. **Normal Unloading / Loading:**
   - *Normal Unloading:* Unloads without micro-weighment.
   - *Normal Loading:* Bay user authorizes loading first; vehicle exits through Main Gate and proceeds to final weighment.

### E. Main Exit Gate, Final Weighment & Re-Entry
1. **Main Exit Gate Scan:** Guard scans vehicle (or enters manually via PWA) and checks loading/unloading completion.
2. **Exit Choice:**
   - **Direct Exit:** Vehicle exits Main Gate and proceeds to **Final Weighment** (same sensors, top/cabin cameras, and override rules; **no allocation check**).
     - System calculates `|Initial Weight - Final Weight|` and compares with invoice material weight → **flags mismatch**.
     - **Suspicious Transaction Flag:** If vehicle exits Main Gate but does not complete final weighment within a **configured time period**, flag as **suspicious transaction**.
   - **Re-Entry (Deliver Another Product):**
     - Vehicle proceeds to final weighment for the previous transaction (storing its final weight) and returns to the **Vehicle Entry Gate** to register a new invoice, re-entry details, parking, and new weighment cycle.
