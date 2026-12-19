# Activity 4 — Test Coverage Review

**Method:** Manual review  
**Status:** Prepared after Code0 daily usage limit was reached. This is not a Code0-generated report.

## Existing test files

- `server/tests/api.test.js`
- `client/tests/applications.test.js`

## Three priority test gaps to verify

| Priority | Test case | Expected result |
|---|---|---|
| High | User A attempts to access User B's applications | Access is denied |
| High | Request uses an invalid or expired JWT | API returns 401 Unauthorized |
| Medium | Application contains invalid or missing fields | API returns an appropriate validation error |

## Additional recommended tests

- Duplicate email registration.
- Incorrect login password.
- Missing required application fields.
- Updating or deleting a nonexistent application.
- Server and database error handling.

## Conclusion

These are recommended test cases, not confirmed failures. They should be implemented and executed to verify the application's behavior.
