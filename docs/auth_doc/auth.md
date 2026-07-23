# UltraLink Authentication API Documentation

## Overview

The UltraLink Authentication module provides secure user authentication and authorization using JWT, refresh token rotation, session management, email verification, password recovery, and Google OAuth.

**Base URL**

```
/auth
```

---

# Authentication Flow

```
Register/Login
      │
      ▼
Create Session
      │
      ▼
Generate Access Token
Generate Refresh Token
      │
      ▼
Hash Refresh Token
      │
      ▼
Store Hash in Session
      │
      ▼
Return Tokens
      │
      ▼
Authenticated Requests
      │
      ▼
Refresh Tokens (Rotation)
      │
      ▼
Logout / Session Revocation
```

---

# Authentication

## Register

Creates a new password account.

**Endpoint**

```
POST /auth/register
```

### Request

```json
{
  "email": "john@example.com",
  "firstName": "John",
  "lastName": "Doe",
  "password": "StrongPassword123!"
}
```

### Response

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "tokenType": "Bearer"
}
```

---

## Login

Authenticates an existing password account.

**Endpoint**

```
POST /auth/login
```

### Request

```json
{
  "email": "john@example.com",
  "password": "StrongPassword123!"
}
```

### Response

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "tokenType": "Bearer"
}
```

---

## Refresh Token

Rotates the refresh token and issues a new token pair.

**Endpoint**

```
POST /auth/refresh
```

### Request

```json
{
  "refreshToken": "<refresh_token>"
}
```

### Response

```json
{
  "accessToken": "...",
  "refreshToken": "...",
  "tokenType": "Bearer"
}
```

---

## Logout

Revokes the current authenticated session.

**Endpoint**

```
POST /auth/logout
```

### Headers

```
Authorization: Bearer <access_token>
```

### Response

```json
{
  "message": "Logged out successfully."
}
```

---

## Current User

Returns the currently authenticated user.

**Endpoint**

```
GET /auth/me
```

### Headers

```
Authorization: Bearer <access_token>
```

### Response

```json
{
  "userId": "uuid",
  "role": "ADMIN"
}
```

---

# Email Verification

## Verify Email

Verifies a user's email address.

**Endpoint**

```
GET /auth/verify-email
```

### Query Parameters

```
token=<verification_token>
```

---

# Password Management

## Forgot Password

Generates a password reset token and sends a reset email.

**Endpoint**

```
POST /auth/forgot-password
```

### Request

```json
{
  "email": "john@example.com"
}
```

### Response

```json
{
  "message": "If an account exists, a password reset email has been sent."
}
```

---

## Reset Password

Resets the user's password using a valid reset token.

**Endpoint**

```
POST /auth/reset-password
```

### Request

```json
{
  "token": "<reset_token>",
  "newPassword": "NewPassword123!"
}
```

### Response

```json
{
  "message": "Password reset successfully."
}
```

---

## Change Password

Allows an authenticated user to change their password.

**Endpoint**

```
POST /auth/change-password
```

### Headers

```
Authorization: Bearer <access_token>
```

### Request

```json
{
  "currentPassword": "OldPassword123!",
  "newPassword": "NewPassword123!"
}
```

### Response

```json
{
  "message": "Password changed successfully."
}
```

---

# Google OAuth

## Login with Google

Redirects the user to Google's OAuth consent screen.

**Endpoint**

```
GET /auth/google
```

---

## Google OAuth Callback

OAuth callback endpoint used by Google after successful authentication.

**Endpoint**

```
GET /auth/google/callback
```

> This endpoint is intended for Google's OAuth flow and should not be called directly by client applications.

---

# Session Management

## Get Active Sessions

Returns all active sessions belonging to the authenticated user.

**Endpoint**

```
GET /sessions
```

### Headers

```
Authorization: Bearer <access_token>
```

---

## Revoke Session

Revokes a specific session.

**Endpoint**

```
DELETE /sessions/:sessionId
```

### Headers

```
Authorization: Bearer <access_token>
```

---

## Logout Other Devices

Revokes every active session except the current one.

**Endpoint**

```
DELETE /sessions/others
```

### Headers

```
Authorization: Bearer <access_token>
```

---

# JWT Payload

Access and refresh tokens contain the following payload:

```json
{
  "sub": "user-id",
  "sid": "session-id",
  "role": "ADMIN"
}
```

| Field  | Description        |
| ------ | ------------------ |
| `sub`  | User ID            |
| `sid`  | Current session ID |
| `role` | User role          |

---

# User Roles

UltraLink supports role-based authorization.

| Role       | Description                          |
| ---------- | ------------------------------------ |
| `ADMIN`    | Full platform access                 |
| `EXPERT`   | Clinical reporting and review        |
| `OPERATOR` | Study upload and workflow operations |

Endpoints requiring authorization are protected using:

- `JwtAuthGuard`
- `RolesGuard`
- `@Roles()`

---

# Token Lifetimes

| Token         | Purpose                             |
| ------------- | ----------------------------------- |
| Access Token  | Used for authenticated API requests |
| Refresh Token | Used to obtain a new access token   |

Refresh tokens are rotated on every successful refresh request.

---

# Security Features

The authentication module includes:

- JWT Authentication
- Refresh Token Rotation
- Session-based Authentication
- Multi-device Support
- Session Revocation
- Password Hashing (bcrypt)
- Email Verification
- Password Reset Flow
- Change Password
- Google OAuth Authentication
- Role-Based Authorization
- JWT Guard
- Roles Guard
- Current User Decorator
- Refresh Token Hashing
- Secure Password Storage

---

# Authentication Architecture

```
Client
   │
   ▼
AuthController
   │
   ▼
AuthService
   ├── UsersService
   ├── AuthAccountsService
   ├── SessionsService
   ├── PasswordService
   ├── TokenService
   └── MailService
         │
         ▼
Prisma
         │
         ▼
PostgreSQL
```

---

# Authentication Status

✅ User Registration

✅ Login

✅ Logout

✅ JWT Authentication

✅ Refresh Token Rotation

✅ Session Management

✅ Email Verification

✅ Forgot Password

✅ Reset Password

✅ Change Password

✅ Google OAuth

✅ Role-Based Authorization

✅ Multi-Device Authentication

The UltraLink authentication subsystem is production-ready and provides a secure foundation for all protected platform services.
