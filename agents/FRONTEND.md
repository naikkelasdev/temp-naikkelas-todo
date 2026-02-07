# Frontend Documentation: Naikkelas

## Tech Stack
- **Framework**: [React 19](https://react.dev/)
- **Build Tool**: [Vite](https://vitejs.dev/)
- **Styling**: [Tailwind CSS](https://tailwindcss.com/) (loaded via CDN for rapid iteration)
- **Icons**: [Lucide React](https://lucide.dev/)
- **Language**: TypeScript (strict mode enabled)

## Component Architecture
The application follows a modular component structure located in `components/`:

- **Layout Components**:
  - `App.tsx`: The main container and state orchestrator.
  - `Sidebar`: Navigation and user profile access.
  - `Header`: Dynamic page titles and notifications.

- **View Components**:
  - `CalendarStrip.tsx`: Horizontal date picker for daily schedule.
  - `MonthCalendar.tsx`: Full-screen interactive monthly calendar.
  - `TaskItem.tsx`: Individual task display with completion toggle.
  - `ProfileView.tsx`: User settings and plan details.

- **Input & Interaction**:
  - `AddTaskWizard.tsx`: Multi-step flow for creating tasks via natural language.
  - `EditTaskPage.tsx`: Full-page form for manual task updates.
  - `CreateTaskInput.tsx`: AI-powered input field for quick task entry.

## Design System
- **Colors**: Defined in `index.html` via Tailwind configuration (Primary: `#FF6B4A`, Surface: `#FFFFFF`/`#1E1E1E`).
- **Typography**: [Plus Jakarta Sans](https://fonts.google.com/specimen/Plus+Jakarta+Sans).
- **Dark Mode**: Supports `class` based dark mode toggling.

## Key Patterns
- **Centralized State**: The `App.tsx` component manages the master `tasks` list and `viewMode`.
- **Natural Language First**: Most interactive elements prioritize AI-assisted data entry.
- **Dynamic Icons**: Using the `Icons` wrapper for consistent Lucide implementation.