# Learning Guide for New Engineers

## 🎯 Quick Start: Understanding This Codebase in 1-2 Hours

This guide will help you understand the User Session Service codebase efficiently.

---

## 📚 Phase 1: Foundation (15-20 minutes)

### Step 1: Understand the Big Picture
**Read these files in order:**

1. **`README.md`** - Overview of the BigTable schema
2. **`package.json`** - Dependencies and project metadata
3. **`main.ts`** - Entry point showing the service structure

**Key Questions to Answer:**
- What does this service do? (Manages user sessions with capabilities)
- What are the two service types? (Node service for internal ops, Web service for public)
- What databases are used? (Spanner for primary storage, Bigtable for cache)

### Step 2: Understand Core Concepts
**Read these files:**

1. **`common/constants.ts`** - Session lifetime (30 days)
2. **`common/session_signer.ts`** - How sessions are signed and validated
3. **`db/schema.yaml`** - Database structure

**Key Concepts:**
- **Session Signing**: Sessions are signed with HMAC-SHA256
  - Format: `{sessionId}|{timestamp}|{signature}`
  - Prevents tampering
- **Dual Storage**: 
  - Spanner = source of truth (transactional, slower)
  - Bigtable = fast cache (for reads)
- **Capabilities**: User permissions (canConsume, canPublish, canBeBilled, canEarn)

---

## 🔍 Phase 2: Core Flow (30-40 minutes)

### Step 3: Follow the Happy Path - Creating a Session

**Read in this order:**

1. **`node/create_session_handler.ts`** - Entry point for session creation
   - Generates UUID for sessionId
   - Writes to Spanner (primary DB)
   - Writes to Bigtable (cache)
   - Returns signed session token

**Trace the flow:**
```
Client Request → CreateSessionHandler.handle()
  ↓
1. Generate sessionId (UUID)
2. Insert into Spanner (UserSession table)
3. Insert into Bigtable (row key: u#${sessionId})
4. Sign the session (SessionBuilder.build())
5. Return signed session to client
```

### Step 4: Follow the Happy Path - Using a Session

**Read in this order:**

1. **`web/check_capability_handler.ts`** - Public endpoint
2. **`common/session_fetcher.ts`** - Core fetching logic
3. **`common/session_signer.ts`** - SessionExtractor class

**Trace the flow:**
```
Client Request (with signed session) → CheckCapabilityHandler.handle()
  ↓
1. Extract sessionId (SessionExtractor.extractSessionId())
   - Validates signature
   - Extracts sessionId from signed token
  ↓
2. Fetch from Bigtable (SessionFetcher.fetch())
   - Query row: u#${sessionId}
   - Check if session expired (renewedTime < now - 30 days)
   - Return user data + capabilities
```

### Step 5: Understand Session Renewal

**Read:**
1. **`web/renew_session_handler.ts`** - How sessions are renewed

**Key Points:**
- Validates session exists in Spanner
- Checks if session hasn't expired
- Updates `renewedTimeMs` in both Spanner and Bigtable
- Extends session lifetime by 30 days from renewal time

---

## 🏗️ Phase 3: Architecture Deep Dive (20-30 minutes)

### Step 6: Database Layer

**Read:**
1. **`db/schema.yaml`** - Schema definition
2. **`db/sql.ts`** - Generated SQL statements
3. **`common/spanner_client.ts`** - Spanner connection
4. **`common/bigtable_client.ts`** - Bigtable connection

**Key Understanding:**
- Schema is defined in YAML, SQL is auto-generated
- Spanner handles transactions (ACID)
- Bigtable is key-value store (fast reads)

### Step 7: Handler Pattern

**Pattern to notice:**
- All handlers extend base interfaces from `@phading/user_session_service_interface`
- Handlers use dependency injection (passed in constructor)
- Static `create()` method for factory pattern
- `handle()` method is the entry point

**Example pattern:**
```typescript
class MyHandler extends MyHandlerInterface {
  public static create(): MyHandler {
    return new MyHandler(dependencies...);
  }
  
  public async handle(...): Promise<Response> {
    // business logic
  }
}
```

### Step 8: Service Registration

**Look at `main.ts` again:**
- Two service registries: `USER_SESSION_NODE_SERVICE` and `USER_SESSION_WEB_SERVICE`
- Each service has multiple handlers
- ServiceHandler manages HTTP routing, CORS, health checks

---

## 🔧 Phase 4: Advanced Topics (15-20 minutes)

### Step 9: Background Jobs

**Read:**
1. **`node/delete_expired_sessions_handler.ts`** - Cleanup job

**Understanding:**
- Periodically deletes expired sessions
- Uses Spanner query to find expired sessions (renewedTimeMs < threshold)
- Deletes from both Spanner and Bigtable

### Step 10: Capability Updates

**Read:**
1. **`node/update_account_capabilities_handler.ts`** - Updates user capabilities

**Key Points:**
- Updates capabilities for all sessions of an account
- Updates Bigtable cache (Spanner is updated separately by another service)
- Uses versioning to track capability changes

---

## 🧪 Phase 5: Testing & Development (10-15 minutes)

### Step 11: Test Files

**Look at test files to understand expected behavior:**
- `common/session_signer_test.ts` - Session signing/validation tests
- `common/session_fetcher_test.ts` - Fetching logic tests
- `node/create_session_handler_test.ts` - Handler tests

**Pattern:**
- Tests use mocks for database clients
- Tests verify both success and error cases

### Step 12: Environment Setup

**Read:**
1. **`env_vars.ts`** - Environment variables
2. **`dev/env.ts`** - Development config
3. **`prod/env.ts`** - Production config
4. **`turnup.md`** - Deployment instructions

---

## 📝 Key Takeaways

### Core Data Flow
```
┌─────────────┐
│   Client    │
└──────┬──────┘
       │
       ▼
┌─────────────────┐
│  HTTP Handler   │
└──────┬──────────┘
       │
       ▼
┌─────────────────┐      ┌──────────┐
│ Session Signer  │◄─────│  GCS     │ (secret key)
└──────┬──────────┘      └──────────┘
       │
       ▼
┌─────────────────┐
│  Session Fetcher│
└──────┬──────────┘
       │
       ├──────────────┐
       ▼              ▼
┌──────────┐    ┌──────────┐
│ Spanner  │    │ Bigtable │
│ (Source) │    │ (Cache)  │
└──────────┘    └──────────┘
```

### Important Constants
- **SESSION_LONGEVITY_MS**: 30 days (2,592,000,000 ms)
- **Session Format**: `{sessionId}|{timestamp}|{signature}`
- **Bigtable Row Key**: `u#${sessionId}`

### Common Patterns
1. **Dependency Injection**: All dependencies passed to constructors
2. **Factory Pattern**: Static `create()` methods
3. **Error Handling**: Uses `@selfage/http_error` for HTTP errors
4. **Logging**: `loggingPrefix` parameter for tracing requests

---

## 🎓 Practice Exercises

1. **Trace a request**: Pick a handler and trace through the code manually
2. **Add logging**: Add console.log statements to understand execution flow
3. **Read tests**: Tests show expected behavior and edge cases
4. **Modify a handler**: Try adding a new capability or changing behavior

---

## 🚨 Common Pitfalls to Avoid

1. **Don't confuse Spanner and Bigtable roles**
   - Spanner = source of truth, transactional
   - Bigtable = cache, fast reads

2. **Session expiration logic**
   - Based on `renewedTimeMs`, not `createdTimeMs`
   - Renewal extends the session by 30 days

3. **Capability storage**
   - Empty string = false
   - Any character (usually "1") = true

4. **Session signing**
   - Always validate signature before trusting sessionId
   - Signature includes timestamp to prevent replay attacks

---

## 📚 Next Steps

1. **Run the service locally**: Check `local/` directory
2. **Read interface definitions**: Check `@phading/user_session_service_interface` package
3. **Understand deployment**: Review `dev/` and `prod/` directories
4. **Explore related services**: This is part of a larger microservices architecture

---

## 💡 Pro Tips

- **Use your IDE's "Go to Definition"** to jump between files
- **Search for usages** of a function/class to see where it's called
- **Read error messages** - they often point to the right file
- **Start with the simplest handler** (like CheckCapabilityHandler) before complex ones
- **Draw diagrams** - visual representation helps understand flow

---

**Estimated Total Time: 1.5 - 2 hours**

Good luck! 🚀

