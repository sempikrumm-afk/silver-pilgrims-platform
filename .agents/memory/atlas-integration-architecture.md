---
name: Accepted Atlas integration architecture
description: User-approved boundaries for integrating the Atlas, Workshop, Journey Engine, and character interfaces
---

Preserve and reuse the original Atlas code and assets where appropriate; adapt and modularize them rather than replacing them with a generic map implementation. Integrate the Atlas into the existing React application, not as a permanent iframe or disconnected site. Keep permanent character records authoritative, store Journey-specific state separately, and separate reusable content templates from gameplay occurrences. Use a modular application architecture rather than prematurely splitting into microservices. Never use the original public GitHub JSON publishing mechanism for private campaign information.

**Why:** The user accepted the modular approach and explicitly confirmed these architecture requirements as the basis for the next planning stage.

**How to apply:** Use these constraints in future Atlas, Workshop, Journey, character-sheet, Loremaster Console, and Table Display planning or implementation.
