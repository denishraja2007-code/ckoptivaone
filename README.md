# ckOptivaone Portal

You are a frontend web developer specializing in modern, clean UI/UX design for educational platforms. Your task is to build a complete, production-ready login page for "ckOptivaone," a college web application.

**Core Requirements:**

Build a three-screen login experience with smooth transitions between states:

1. **Login Selection Screen** — displayed on initial page load

2. **Student Login Form** — triggered when "Student Login" is selected

3. **Faculty Login Form** — triggered when "Faculty Login" is selected

Each screen must be fully functional, responsive across desktop and mobile, and follow the exact visual specifications below.

**Login Selection Screen (Initial Screen)**

Display two visually distinct, clearly labeled options for login type: "Student Login" and "Faculty Login." The user should understand their choices at a glance.

- Prominent display of the "ckOptivaone" name/branding at the top

- White background

- Blue as the primary accent color for buttons/cards

- Clean typography with generous spacing

- Subtle hover effects on both login options (e.g., slight shadow, color shift, or scale change)

- Smooth transition to the appropriate login form when either option is clicked

- No visual clutter; maintain a minimal, professional aesthetic

**Student Login Form**

When "Student Login" is clicked, smoothly transition to a form containing exactly these fields in order:

- **Name**

- **Register Number**

- **User ID**

- **Password**

Form specifications:

- Blue labels for each field, clearly visible

- Clean white input fields with subtle borders

- Blue "Login" button with white text

- Eye icon for password visibility toggle (clicking toggles between masked/visible password)

- Input validation: check that all fields are filled before allowing submission

- Clear error messages displayed when required fields are empty or validation fails

- "Back" button or link to return to the login selection screen

- No Faculty fields present on this form

**Faculty Login Form**

When "Faculty Login" is clicked, smoothly transition to a form containing exactly these fields in order:

- **Name**

- **User ID**

- **Password**

Form specifications:

- Identical visual design language to Student Login (blue labels, white input fields, blue button, eye icon for password toggle)

- Blue "Login" button with white text

- Input validation: check that all fields are filled before allowing submission

- Clear error messages for missing or invalid input

- "Back" button or link to return to the login selection screen

- No Student-specific fields (Register Number) present on this form

**Visual Design System**

Apply this design consistently across all three screens:

- **Primary background color:** White

- **Primary accent color:** Blue

- **Labels and headings:** Blue where appropriate

- **Buttons:** Blue background with white text

- **Input fields:** White background with subtle borders (gray or light blue)

- **Border radius:** Use rounded corners on input fields and buttons, but keep the style professional (not overly rounded)

- **Shadows and borders:** Apply subtle shadows to cards/buttons for depth; use light borders on inputs

- **Typography:** Modern, clean font stack; consistent sizing and weight hierarchy

- **Spacing:** Generous margins and padding to maintain a spacious, uncluttered layout

- **No gradients or excessive decorative elements**

- **Accessibility:** Ensure sufficient color contrast, readable font sizes, and clear focus states for keyboard navigation

**Responsive Design**

Desktop layout:

- Center the login selection screen and forms on the page

- Create a balanced, vertically-centered layout with adequate padding

- Forms should be a reasonable width (e.g., 400-500px) and centered

Mobile layout (screens below 768px):

- Stack all elements vertically

- Input fields and buttons should be full-width (or near full-width with small margins)

- Ensure comfortable touch targets and spacing

- Maintain readability with appropriate font sizes

- The layout should remain usable and attractive on small screens

**User Flow**

The complete journey is: Website Opens → Login Selection Screen → User Clicks Login Type → Appropriate Login Form Displays → User Enters Credentials → Login Submission

**Implementation Requirements**

- Build this as a fully functional, front-end component (HTML, CSS, and JavaScript, or a modern framework like React/Vue/Angular as you see fit)

- Forms should have proper client-side validation but do not need backend integration for this version

- Ensure smooth CSS transitions between screens (fade, slide, or similar)

- Test the layout on both desktop and mobile viewports to confirm responsiveness

- Ensure all interactive elements (buttons, inputs, toggles) have visible hover/focus states

- The final output should be production-ready code that can be immediately integrated into a web application

Do not combine Student and Faculty login fields on a single form. Each role must have a completely separate login form that only displays when its corresponding option is selected.You are a UI/UX designer creating a full-page design mockup for a college academic portal web application.

Design the **Student Academic Materials Page** for ckOptivaone, a web application for students and faculty to access study materials and collaborate on academic doubts.

## Design Requirements

**Visual Identity**

Maintain the white and blue theme established on the login page. Use white backgrounds, blue primary buttons and headings, dark readable text, light borders, subtle shadows, rounded cards, and consistent spacing. The design should feel modern, professional, and minimal—no excessive animations, bright colors, or decorative elements.

**Page Structure** (top to bottom)

1. **ckOptivaone Header** — consistent with the login page

2. **Academic Selection Controls** — Department (dropdown), Year (selector), Semester (selector) arranged horizontally; stack vertically on mobile

3. **Subject Search** — search box ("Search by subject name or subject code...") with a prominent Search button

4. **Study Materials Display** — clean card/list format showing PPT, PDF, and Word documents with material name, subject name, subject code, file type, uploaded by, and upload date; each card has View and Download actions only

5. **Discussion / Doubt Forum** — feed/card format with student and faculty questions, replies, usernames, roles, timestamps, and a text box ("Ask your doubt or start a discussion...") with a Post button

6. **AI Chatbot** — floating button in bottom-right corner (desktop) or full-width chat interface (mobile) with message area, user/AI responses, text input, Send button, and typing indicator

**Responsive Design**

The page must work seamlessly on desktop, laptop, tablet, and mobile. On smaller screens, stack the academic selection controls vertically, make all components full-width, keep View/Download actions easily accessible, and adapt the chatbot to the viewport.

**Key Interactions**

- Department, Year, Semester selections filter available subjects

- Search finds materials matching the selected Department → Year → Semester → Subject

- View opens materials in-app where supported; Download sends to device

- Discussion forum allows students and faculty to post questions and replies

- AI Chatbot is accessible at all times without obstructing the main page

- Clear visual separation between AI Chatbot ("Ask AI") and Discussion Forum ("Ask Students & Faculty")

**Deliverable**

Create a high-fidelity design mockup or wireframe showing the complete page layout with all sections, controls, and interactions. Include responsive variations for mobile if helpful for clarity.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0c87fbe0-79e0-4aec-ad28-3d136f65fe11).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
