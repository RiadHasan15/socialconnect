# Raffle Minimum Entries Feature

## Overview
The raffle system now includes support for **minimum entry requirements**. This ensures raffles only complete when they have sufficient participation, improving user experience and raffle value.

## Features Added

### 1. **Minimum Entries Field**
- Admins can set a minimum number of entries required before a raffle can be completed
- Set to `0` for no minimum (default behavior)
- Example: Set to `500` to require at least 500 entries before winners can be drawn

### 2. **Completion Eligibility Checking**
- New API endpoint: `/api/raffles/eligibility/[raffle_id]`
- Checks if raffle meets minimum requirements
- Returns current status and progress

### 3. **Failed Raffle Handling**
- New API endpoint: `/api/admin/raffles/handle-failed`
- Automatically refunds all participants if raffle fails to meet minimum
- Processes both coin and ruby refunds with full transaction logging

### 4. **Admin Interface Updates**
- New "Eligibility" column in admin raffle management
- Real-time progress tracking: `current/required (percentage%)`
- Visual indicators for eligible/not eligible status
- Refund button for failed raffles

## How It Works

### **For Admins:**

1. **Creating Raffles:**
   - Set minimum entries required (e.g., 500)
   - Raffle will show as "awaiting minimum" until requirement is met
   
2. **Monitoring Progress:**
   - Admin panel shows current entries vs required
   - Status updates in real-time
   - Clear messaging about raffle eligibility

3. **Handling Failed Raffles:**
   - If raffle ends without meeting minimum, admin can refund all participants
   - One-click refund process with transaction logging
   - Raffle status changes to "cancelled"

### **For Users:**

1. **Entry Process:**
   - Users can still enter raffles normally
   - System tracks progress toward minimum requirement
   
2. **Transparency:**
   - Users can see if minimum requirements exist
   - Progress is visible on raffle detail pages

3. **Automatic Refunds:**
   - If raffle fails, users get automatic refunds
   - Full transaction history maintained

## Technical Implementation

### **Database Changes:**
```sql
-- New column in raffles table
ALTER TABLE raffles ADD COLUMN min_entries_required INTEGER DEFAULT 0;
```

### **New Functions:**
- `check_raffle_completion_eligibility()` - Checks if raffle can complete
- `handle_failed_raffle()` - Processes refunds for failed raffles
- Updated `draw_raffle_winners()` - Validates minimum before drawing

### **API Endpoints:**
- `GET /api/raffles/eligibility/[raffle_id]` - Check eligibility
- `POST /api/admin/raffles/handle-failed` - Handle failed raffles

## Examples

### **High-Value Raffle (iPhone giveaway):**
- Minimum: 1000 entries
- Ensures sufficient participation
- If only 800 entries by end date → automatic refund

### **Community Raffle (Gift cards):**
- Minimum: 200 entries  
- Builds community engagement
- Guarantees minimum prize pool value

### **No Minimum Raffle (Small prizes):**
- Minimum: 0
- Works exactly like before
- Any number of participants valid

## Benefits

1. **Quality Control:** Ensures raffles have meaningful participation
2. **User Trust:** Participants know raffles won't disappoint
3. **Fair Refunds:** Automatic process if minimum not met  
4. **Admin Control:** Full visibility and management tools
5. **Transparency:** Clear progress tracking and messaging

## Admin Instructions

1. **Set Minimum:** When creating/editing raffles, set the "Minimum Entries Required" field
2. **Monitor Progress:** Check the Eligibility column for real-time status
3. **Handle Failures:** Use the refund button (💰) for raffles that don't meet minimum
4. **Draw Winners:** System prevents drawing until minimum is met

This feature significantly improves the raffle experience by ensuring adequate participation and providing clear processes for handling edge cases!