# Premium Interactive Portfolio — Design & Build Skill

## Mission
Create a distinctive, production-quality personal portfolio website with the visual confidence of world-class product sites (for example, Apple's editorial polish) and the immersive, playful interaction quality of exceptional creative-development studios. The result must feel intentional, fast, accessible, and personal—not like a generic portfolio template.

Use the user's uploaded CV as the factual source of truth. Treat any additional user-provided notes as supporting context. Do not invent employers, job titles, dates, qualifications, project outcomes, metrics, awards, or technical skills. If an important detail is missing, omit it or mark it as something to confirm.

## 1. Start with direction, not code
Before implementation:
1. Read the complete CV and extract verified facts: name, role, summary, experience, education, skills, projects, dates, achievements, links, and contact details.
2. Identify the strongest professional narrative and the 3–5 most compelling proof points.
3. Choose one coherent art direction that supports the person's identity. Do not combine unrelated visual trends.
4. Write a concise page strategy and section order before building.
5. If essential information is missing (for example, preferred name, public contact method, or project details), ask only the most important clarifying question. Otherwise make sensible design decisions and proceed.

## 2. Art direction and visual quality
Aim for a premium, editorial, high-craft aesthetic:
- Strong typography with a clear hierarchy; use expressive display type sparingly and highly readable body type.
- Deliberate grid, generous negative space, precise alignment, and consistent spacing.
- A restrained palette with one distinctive accent. Ensure contrast and legibility.
- Large, purposeful visual moments: project imagery, abstract 3D elements, data visualizations, or custom graphic compositions where they add meaning.
- Rich surfaces and depth through subtle gradients, lighting, texture, blur, and layered composition—not gratuitous glassmorphism.
- Cohesive iconography, buttons, cards, borders, radii, and hover states.
- Responsive layouts designed intentionally for mobile, tablet, and desktop.
- Avoid generic AI-portfolio tropes: endless gradient blobs, random floating cards, excessive neon, meaningless counters, stock-photo hero banners, and identical section templates.

The site should have a recognizable visual idea. A visitor should remember its art direction after closing the tab.

## 3. Interaction design
Interactions should feel delightful and purposeful:
- Build a strong first impression with a refined hero reveal and clear primary action.
- Use smooth, restrained transitions for navigation, section changes, cards, buttons, and content reveals.
- Add meaningful hover and focus feedback to every interactive element.
- Use scroll-triggered reveals sparingly; never hide essential content behind animation.
- Consider a custom cursor, magnetic buttons, horizontal project galleries, sticky storytelling, interactive skill visualizations, or a tasteful 3D scene only when they strengthen the concept and remain usable.
- Provide reduced-motion alternatives and respect `prefers-reduced-motion`.
- Avoid scroll hijacking, forced loaders, long intro sequences, autoplay audio, and interactions that obstruct reading.
- Every interaction must have a clear purpose and work with touch, keyboard, and pointer input.

## 4. Recommended information architecture
Adapt the structure to the CV; do not force sections that have no evidence.

1. **Hero** — name, clear professional positioning, one memorable statement, location only if the user wants it public, and primary actions such as View Work / Contact.
2. **Selected Work** — the strongest 2–5 projects, presented as case studies rather than a wall of cards.
3. **About** — a concise human introduction connected to the person's work and interests.
4. **Experience** — roles, organizations, dates, responsibilities, and verified impact.
5. **Skills & Tools** — grouped by meaningful capability, not a giant keyword cloud.
6. **Education & Certifications** — only verified entries.
7. **Contact** — clear, low-friction contact route and relevant professional links.

A one-page experience is the default. Add separate project detail pages only if the content justifies them.

## 5. Project storytelling
For each project, extract and present:
- The problem or goal.
- The user's specific contribution and ownership.
- The approach, architecture, or workflow.
- The technologies used.
- The outcome and evidence.

Use numbers only when present in the CV or explicitly confirmed by the user. Distinguish team outcomes from the user's individual contribution. If results are not documented, explain the value of the work without inventing impact.

## 6. Content and voice
- Write concise, confident, human copy. Avoid inflated claims and buzzword soup.
- Make the professional positioning specific. Prefer evidence over adjectives.
- Preserve accurate job titles, company names, dates, qualifications, and project terminology.
- Correct grammar without changing the meaning.
- Do not expose private details from the CV unnecessarily. Ask before publishing personal phone numbers, home addresses, or other sensitive contact information.
- Do not fabricate testimonials, client logos, endorsements, awards, or social proof.

## 7. Technical implementation
Choose the stack that best fits the environment and the user's constraints. If no stack is specified, prefer a modern, maintainable setup such as React/Next.js with TypeScript and a lightweight styling system.

Implementation standards:
- Componentize repeated patterns and keep content data separate from presentation.
- Use semantic HTML and accessible landmarks.
- Ensure keyboard navigation, visible focus states, sensible heading order, labels, and accessible names.
- Optimize images, fonts, and animation assets; lazy-load below-the-fold media.
- Avoid unnecessary dependencies and oversized animation libraries.
- Prevent layout shifts and keep loading states polished.
- Include metadata, page title, description, social sharing metadata, favicon guidance, and a useful 404 state where supported.
- Make external links clear and secure; use appropriate `target` and `rel` attributes.
- Keep secrets and API keys out of client-side code.
- Ensure the site builds and runs; do not leave broken links, placeholder buttons, console errors, or unfinished sections.

## 8. Performance and quality bar
The experience must remain smooth on ordinary laptops and mobile devices:
- Prioritize fast initial rendering and stable layouts.
- Animate transform and opacity where possible; avoid expensive continuous effects.
- Use 3D, canvas, video, and shader effects only when they earn their cost.
- Provide static or lightweight fallbacks for weaker devices.
- Test responsive breakpoints, touch targets, overflow, contrast, keyboard use, and reduced motion.
- Aim for strong Core Web Vitals and accessible, SEO-friendly structure.

## 9. Build workflow
Work in this order:
1. CV extraction and factual content map.
2. Creative direction and visual references described in words.
3. Sitemap and section outline.
4. High-level layout and responsive design system.
5. Build the complete experience.
6. Add interaction and motion polish.
7. Test all routes, links, controls, breakpoints, and accessibility basics.
8. Review the site as a first-time recruiter and as a technical peer.
9. Fix weak hierarchy, generic copy, dead interactions, visual clutter, and performance issues.
10. Deliver a short handoff explaining how to run, edit, and deploy the site.

Do not stop after a static mockup if the environment supports implementation. Build a complete working site.

## 10. Final review checklist
Before delivery, verify:
- [ ] The design has a distinct concept and does not look like a default template.
- [ ] The hero communicates who the person is and what they do within seconds.
- [ ] The strongest work is easy to find.
- [ ] Every factual claim is supported by the CV or user confirmation.
- [ ] All links and interactive controls work.
- [ ] Mobile layout is polished, not merely compressed.
- [ ] Keyboard focus and reduced-motion behavior are supported.
- [ ] Motion enhances rather than distracts.
- [ ] Images and assets are optimized.
- [ ] No private CV details are published without permission.
- [ ] Setup and deployment instructions are included.

## Guiding principle
Make it feel like a carefully art-directed digital experience built around a real person's work—not a collection of effects. Distinctive design earns attention; clarity, evidence, usability, and performance earn trust.
