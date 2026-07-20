# VoyageAI — AI-Powered Travel Lead Assistant 🚀

An intelligent, full-stack travel consultation and lead qualification platform built with **Next.js 15 (App Router)**, **Vercel AI SDK (`ai`)**, **Google Gemini AI (`@ai-sdk/google`)**, and a high-friction **Machined 3D Skeuomorphic Beveled UI**.

---

## 🌟 Overview

Travel agencies handle thousands of inquiries daily. While some users are casually exploring, others are genuine high-value buyers. **VoyageAI** acts as an empathetic, expert travel consultant that talks naturally with users, retains context across turns, extracts structured travel preferences, and dynamically evaluates **buying intent** to capture sales leads when qualified.

---

## 🧠 Lead Detection & Qualification Logic (Core Assignment Mechanics)

### 1. Dual-Phase Intent Extraction Architecture
Every time the user communicates, VoyageAI passes the transcript through a dual extraction pipeline:
1. **Generative Structured Extraction (`generateObject` via Vercel AI SDK)**: Parses raw conversational text into structured Zod types (`destination`, `budget`, `travellers`, `travelDate`, `tripType`, `name`, `phone`, etc.).
2. **Deterministic Scoring Engine (`lib/lead-scoring.ts`)**: Evaluates captured parameters against a quantitative intent matrix to compute a reproducible **Lead Score (0-100)** and **Confidence Rating**.

---

### 2. Lead Scoring Matrix (0 to 100 Points)

| Parameter / Signal | Points | Criteria & Intent Indicator |
| :--- | :--- | :--- |
| **Destination** | **+20 pts** | Stated specific location (e.g., Bali, Paris, Maldives) |
| **Trip Type / Purpose** | **+15 pts** | Specified intent (e.g., Honeymoon, Family Vacation, Luxury) |
| **Travel Dates / Month** | **+15 pts** | Specific time window (e.g., "December", "Oct 15 - Oct 22") |
| **Travellers Count** | **+10 pts** | Exact group size (e.g., "2 adults", "family of 4") |
| **Budget** | **+15 pts** | Clear budget specified (e.g., "Rs 2 Lakh", "$3,000") |
| **Customer Name** | **+10 pts** | User's full name captured |
| **Phone Number / Contact** | **+15 pts** | Phone/WhatsApp number captured |

#### Qualification Status Tiers:
- **0 - 29**: `Exploring` (Generic questions, casual interest)
- **30 - 59**: `Engaged` (Specific travel intent, missing contact info)
- **60 - 89**: `Qualified Lead` (Key requirements captured + contact info)
- **90 - 100**: `Hot Lead` (Complete requirement profile + verified contact details)

---

### 3. Confidence Rating Definition

The **Confidence Rating** (`Low`, `Medium`, `High`) measures how reliable the qualification assessment is based on parameter density:

- **`High Confidence`**: Contact details (Name + Phone) captured **AND** at least 2 key travel criteria (e.g., Destination + Budget/Dates) specified.
- **`Medium Confidence`**: 3+ travel criteria filled (e.g., Destination, Budget, Travellers), even if contact details are not yet provided.
- **`Low Confidence`**: Only 1-2 generic parameters captured without concrete timeframe or budget.

---

### 4. Edge Case Handling Strategy

1. **Unprompted Early Contact Details**:
   - *Behavior*: If a user shares their phone number in message #1 ("Hi, call me at 9876543210"), VoyageAI acknowledges it warmly, captures the contact info immediately, but **does NOT qualify the lead yet**. It continues asking natural follow-up questions to understand destination and budget before marking the lead as qualified.
2. **Declined Contact Info**:
   - *Behavior*: If the user declines ("I don't want to share my number yet"), the assistant respects their privacy without being pushy. It continues answering travel questions, updates the lead score to ~35-40 (Medium Confidence), and flags it for soft follow-up.
3. **Vague / Incomplete Timeframes ("sometime next year")**:
   - *Behavior*: The scoring engine awards +5 points (vague) instead of +15 (concrete) for travel dates, normalizing the string to `"Sometime Next Year (Flexible)"` and adjusting confidence.
4. **Changing Intent / Shifting Topics**:
   - *Behavior*: The real-time tracker overwrites parameters dynamically based on the latest context (e.g., switching from "Europe" to "Bali").

---

## 📄 Sample Conversation Transcripts & Resulting Lead JSON

### Sample 1: Qualified Sales Lead (Bali Honeymoon)

**Transcript**:
```text
User: I'm planning a honeymoon in Bali this December.
Assistant: That's exciting! Approximately how many people will be travelling?
User: Two adults.
Assistant: Great! Do you already have a budget in mind?
User: Around Rs 2 lakh.
Assistant: Perfect. If you'd like a travel consultant to help with personalized packages, may I have your name and contact number?
User: Rahul Verma, +91 999999999
```

**Resulting Lead JSON**:
```json
{
  "conversationId": "conv_18422",
  "customer": {
    "name": "Rahul Verma",
    "phone": "+91 999999999",
    "email": null
  },
  "travel": {
    "destination": "Bali",
    "departureCity": null,
    "travelDate": "December",
    "travellers": 2,
    "budget": "Rs 2,00,000",
    "duration": null,
    "tripType": "Honeymoon",
    "specialRequirements": null
  },
  "qualification": {
    "leadScore": 95,
    "confidence": "High",
    "reason": "Destination (Bali), trip type (Honeymoon), travellers (2), budget (Rs 2,00,000), name, and phone number captured.",
    "summary": "Rahul Verma planning a honeymoon to Bali in December for 2 traveler(s) with a budget of Rs 2,00,000",
    "isQualified": true,
    "status": "Hot Lead"
  },
  "createdAt": "2026-07-19T23:35:00Z",
  "updatedAt": "2026-07-19T23:35:10Z"
}
```

---

### Sample 2: Edge Case — Unprompted Early Contact

**Transcript**:
```text
User: Need help booking for 2 adults, here's my contact number +91 9876543210.
Assistant: Thank you for sharing your contact number! I'd love to help craft the perfect trip for the two of you. Where are you thinking of traveling, or what kind of experience are you looking for?
```

**Resulting Lead JSON**:
```json
{
  "conversationId": "conv_98214",
  "customer": {
    "name": null,
    "phone": "+91 9876543210",
    "email": null
  },
  "travel": {
    "destination": null,
    "departureCity": null,
    "travelDate": null,
    "travellers": 2,
    "budget": null,
    "duration": null,
    "tripType": null,
    "specialRequirements": null
  },
  "qualification": {
    "leadScore": 25,
    "confidence": "Medium",
    "reason": "Phone number captured early with 2 travellers. Awaiting destination and budget details.",
    "summary": "planning a trip for 2 traveler(s)",
    "isQualified": false,
    "status": "Exploring"
  },
  "createdAt": "2026-07-19T23:35:20Z",
  "updatedAt": "2026-07-19T23:35:25Z"
}
```

---

### Sample 3: Generic Inquiry & Declining Contact

**Transcript**:
```text
User: Tell me about Bali.
Assistant: Bali offers pristine beaches, volcanic mountains, and rich cultural temples like Uluwatu. Are you planning a specific trip?
User: Just exploring for now, don't want to share contact info.
Assistant: Completely understand! Take your time exploring. Let me know if you'd like recommendations on top attractions or best months to visit.
```

**Resulting Lead JSON**:
```json
{
  "conversationId": "conv_44102",
  "customer": {
    "name": null,
    "phone": null,
    "email": null
  },
  "travel": {
    "destination": "Bali",
    "departureCity": null,
    "travelDate": "Sometime next year",
    "travellers": null,
    "budget": null,
    "duration": null,
    "tripType": "General Exploration",
    "specialRequirements": null
  },
  "qualification": {
    "leadScore": 25,
    "confidence": "Low",
    "reason": "General destination inquiry (Bali). Contact info explicitly declined.",
    "summary": "planning a trip to Bali",
    "isQualified": false,
    "status": "Exploring"
  },
  "createdAt": "2026-07-19T23:35:30Z",
  "updatedAt": "2026-07-19T23:35:35Z"
}
```

---

## 🎨 Machined 3D Skeuomorphic Beveled UI Design System

The application implements a high-friction, tactile **3D Beveled and Debossed UI Chassis**:
- **Console Frame (`#171717`)**: Top specular light highlights (`border-t border-white/22`), inner top gloss (`inset 0 1.5px 0 0 rgba(255,255,255,0.08)`), bottom lip occlusion shadow (`inset 0 -1.5px 0 0 rgba(0,0,0,0.45)`), and dual-frequency ambient drop shadows (`0 30px 80px rgba(0,0,0,0.65)`).
- **Recessed Trays (`#090909`)**: Deep obsidian sockets with inner occlusion shadows (`inset 0 2px 4px rgba(0,0,0,0.8)`).
- **Input Wells (`#050505`)**: Depressed interactive slots.
- **Live Captured Fields Panel**: Real-time side panel displaying extracted parameters (Destination, Budget, Travellers, Dates, Name, Phone) alongside an animated radial **Score Gauge**.

---

## 📽️ Loom Video Walkthrough Script (Under 5 Minutes)

When recording your Loom video, follow this structured breakdown:

1. **0:00 - 0:45: Project Overview & UI Aesthetics**
   - Introduce the project as an AI-powered Travel Lead Assistant built with Next.js & Vercel AI SDK.
   - Highlight the **Machined 3D Skeuomorphic Beveled UI** chassis, the live intent tracker side panel, and the real-time score meter.
2. **0:45 - 2:15: Live Demo — Qualified Lead Flow (Sample 1)**
   - Click the "Honeymoon in Bali" demo scenario or type: *"I'm planning a honeymoon in Bali this December for 2 adults with a budget of Rs 2 lakh."*
   - Show how the Live Tracker extracts `Destination`, `Trip Type`, `Travellers`, `Budget`, and `Dates` in real time as the score jumps from 10 ➔ 60 ➔ 80.
   - Provide Rahul Verma's contact details (`+91 999999999`) and show the celebratory confetti, score reaching **95**, and status becoming **Hot Lead**.
3. **2:15 - 3:30: Edge Case Demonstrations**
   - Click **Unprompted Early Contact**: Demonstrate how early contact info is captured without prematurely marking the lead qualified.
   - Click **Generic Inquiry & Vague Dates**: Show non-pushy AI behavior when contact info is refused or dates are vague.
4. **3:30 - 4:30: Lead Database & JSON Inspector**
   - Click **"Saved Leads"** in the top navigation deck.
   - Show the saved lead records, inspect full lead JSON output, and demonstrate transcript history.
5. **4:30 - 5:00: Lead Scoring Code & Wrap-up**
   - Briefly explain `lib/lead-scoring.ts` and `app/api/extract-lead/route.ts` architecture.

---

## 🛠️ Quickstart & Local Setup

### Prerequisites
- Node.js 18+ installed

### Installation & Execution
```bash
# 1. Install dependencies
npm install

# 2. Add your Gemini API Key in .env.local (or directly in the UI Header)
echo "GEMINI_API_KEY=your_gemini_api_key_here" > .env.local

# 3. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 🛠️ Tech Stack
- **Framework**: Next.js 15 (App Router)
- **AI Orchestration**: Vercel AI SDK (`ai`), `@ai-sdk/google` (Gemini 2.5 Flash)
- **Styling**: Tailwind CSS with custom 3D Skeuomorphic Beveled token engine
- **Icons**: Lucide React
- **Effects**: Canvas Confetti
