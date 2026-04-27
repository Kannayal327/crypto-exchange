import "./AboutPage.css";

const pillars = [
  {
    title: "Lower bank-freeze risk guidance",
    description:
      "We guide customers through a controlled transfer process designed to reduce bank-freeze problems and avoid confusion during payment handling.",
  },
  {
    title: "Fast withdrawal handling",
    description:
      "Our workflow is built around quick review and fast withdrawal updates so users are not left waiting without status visibility.",
  },
  {
    title: "All days working",
    description:
      "We keep our support and exchange operations active throughout the week so customers can move funds on their own schedule.",
  },
  {
    title: "Transparent exchange flow",
    description:
      "From rate visibility to proof upload and tracking, every step is presented clearly before and after a user places an exchange request.",
  },
  {
    title: "Manual review for safety",
    description:
      "Manual checks help us confirm payment details, protect users from wrong transfers, and keep exchange requests accurate.",
  },
  {
    title: "Responsive customer support",
    description:
      "We focus on quick responses, status clarity, and direct follow-up so users always know what is happening with their exchange.",
  },
];

const highlights = [
  "Crypto to INR and INR to crypto support in one clean flow",
  "Visible reserves and rate cards for better trust signals",
  "Simple proof-upload process for manual verification exchanges",
  "Built to scale into dashboards, tickets, history, and account tools",
];

export default function AboutPage() {
  return (
    <section className="about-page page-section">
      <div className="container">
        <div className="about-page__hero">
          <p className="eyebrow">About us</p>
          <h1 className="page-heading">A trusted exchange process focused on speed, clarity, and customer confidence.</h1>
          <p className="page-copy">
            We are building this exchange platform around practical user needs: faster withdrawals, all-days support,
            lower bank-freeze risk guidance, clear proof submission, and a transparent manual review process.
          </p>
        </div>

        <div className="surface-card about-page__highlight-card">
          <h2>Why customers choose this exchange</h2>
          <div className="about-page__highlights">
            {highlights.map((item) => (
              <p key={item}>{item}</p>
            ))}
          </div>
        </div>

        <div className="about-page__grid">
          {pillars.map((pillar) => (
            <article key={pillar.title} className="surface-card about-page__card">
              <h2>{pillar.title}</h2>
              <p>{pillar.description}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
