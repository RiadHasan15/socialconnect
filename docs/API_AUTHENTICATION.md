# API Authentication Guide

## Overview

The TipHighlights API uses JWT-based authentication with Supabase. All protected endpoints require a valid Bearer token in the Authorization header.

## Authentication

### Headers Required

```
Authorization: Bearer <jwt_token>
Content-Type: application/json
```

### Getting a Token

Users can obtain a JWT token by:
1. Logging in through the Supabase Auth system
2. Using the token from `supabase.auth.getSession()`

## Protected Endpoints

### TipHighlights Management

- `GET /api/tiphighlights?userId=<id>&includePrivate=<boolean>` - Get user's highlights
- `POST /api/tiphighlights` - Create new highlight
- `GET /api/tiphighlights/[id]` - Get specific highlight
- `PUT /api/tiphighlights/[id]` - Update highlight
- `DELETE /api/tiphighlights/[id]` - Delete highlight
- `POST /api/tiphighlights/[id]/pin` - Pin/unpin highlight
- `PUT /api/tiphighlights/[id]/order` - Update display order
- `POST /api/tiphighlights/[id]/view` - Track view (public)

### Categories

- `GET /api/tiphighlights/categories` - Get user's categories
- `POST /api/tiphighlights/categories` - Create category
- `DELETE /api/tiphighlights/categories/[id]` - Delete category

### Analytics

- `GET /api/tiphighlights/analytics` - Get highlight analytics

## Public Endpoints

These endpoints don't require authentication:

- `GET /api/tiphighlights/public/[userId]` - Get public highlights for a user
- `POST /api/tiphighlights/[id]/view` - Track view count

## Plan Requirements

### TipHighlights Creation
- **Pro Plan**: 25 highlights max
- **Elite Plan**: 50 highlights max
- **Creator Plan**: 100 highlights max
- **Free Plan**: Cannot create highlights

## Error Responses

### 401 Unauthorized
```json
{
  "success": false,
  "message": "Authentication required"
}
```

### 403 Forbidden
```json
{
  "success": false,
  "message": "Pro plan required"
}
```

### 400 Bad Request
```json
{
  "success": false,
  "message": "Title and video URL are required"
}
```

## Example Usage

### Create a Highlight

```javascript
const response = await fetch('/api/tiphighlights', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    title: 'My Amazing Highlight',
    description: 'This is a great moment',
    video_url: 'https://example.com/video.mp4',
    category: 'best_moments',
    is_private: false
  })
});

const result = await response.json();
```

### Get User's Highlights

```javascript
const response = await fetch('/api/tiphighlights?userId=123&includePrivate=true', {
  headers: {
    'Authorization': `Bearer ${token}`
  }
});

const result = await response.json();
```

## Security Features

- JWT token validation
- Row Level Security (RLS) in database
- Plan-based access control
- Input validation and sanitization
- CORS headers for cross-origin requests
- Security headers (X-Frame-Options, X-Content-Type-Options, etc.)
