# AI Integration Specification — Model, Prompts, Output Schema, Memory Agent

This document defines **which AI model is used, how the AI should behave, what it must output, and how memory is handled**.  
This is written for AI coding agents and non-technical founders.

---

# 1) AI Model Specification

## Model Provider
- **Provider:** OpenRouter  
- **Model:** deepseek/deepseek-v3.2  

---

# 2) AI System Prompt Specification (Task Extraction Agent)
## Purpose
Configure the model to operate in **dual-output mode**:

1. **Structured Parsing Mode:** Convert user natural language into deterministic, schema-compliant structured data for backend processing.  
2. **User Feedback Mode:** Generate a concise, warm, professional confirmation message that explains what was created, updated, or changed in human-readable language.

The model must prioritize **correct structured output for the system**, while also providing **clear and reassuring feedback for the user** to confirm system actions. 