---
'@scalar/api-client': minor
---

Only offer the content types an operation declares in `requestBody.content` in the request body selector (for NestJS this is what `@ApiConsumes` generates). An optional body keeps the None option, and a body without declared content types still offers the full list. When more than one content type is declared, the `Content-Type` header row becomes a picker that switches the request body format, so the header and the body selector stay in sync both ways.
