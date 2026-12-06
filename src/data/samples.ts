export interface SampleRequest {
  id: string;
  title: string;
  description: string;
  text: string;
}

export const SAMPLE_REQUESTS: SampleRequest[] = [
  {
    id: "architecture",
    title: "Architecture studio site",
    description: "Clear budget and deadline, but the visual style is subjective.",
    text: "Build me a modern website for our architecture studio. We need a projects gallery and a contact form. We will send over the photos and copy. The budget is $8,000 and we'd like it live by March 15.",
  },
  {
    id: "clinic",
    title: "Clinic booking app",
    description: "A mobile booking flow with an urgent, undefined deadline.",
    text: "We need a simple, clean booking app for our physiotherapy clinic. Patients should be able to see available slots and book online. It has to work on phones. ASAP.",
  },
  {
    id: "commerce",
    title: "E-commerce redesign",
    description: "A premium restyle with a rough budget and launch target.",
    text: "Our online store feels outdated. We want a premium redesign that makes browsing feel effortless, with faster checkout and a loyalty programme. Budget is around $15k, launch before Black Friday.",
  },
  {
    id: "startup",
    title: "Startup landing page",
    description: "A one-page brief with no deadline and a vague tone.",
    text: "Need a sleek landing page for our AI startup. Make it look professional and trustworthy, with a waitlist form. We can provide the logo. No fixed deadline yet.",
  },
];
