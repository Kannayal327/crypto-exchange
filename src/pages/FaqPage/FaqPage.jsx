import "./FaqPage.css";

const faqItems = [
  {
    question: "How does this exchange help reduce bank-freeze problems?",
    answer:
      "We guide users to follow the correct transfer route, ask for clear payment proof, and keep the process structured so payment mismatches are less likely.",
  },
  {
    question: "How fast are withdrawals processed?",
    answer:
      "Withdrawal timing depends on payment confirmation and review, but the platform is designed around fast handling and clear status updates.",
  },
  {
    question: "Do you work every day?",
    answer:
      "Yes. The exchange flow is planned around all-days availability so users can submit and track requests without waiting for limited weekly windows.",
  },
  {
    question: "How is the rate calculated on the homepage?",
    answer:
      "The current demo uses a fixed example rate of 1 USDT = 86 INR, and the receive amount updates instantly as the user types.",
  },
  {
    question: "What happens after I click Exchange Now?",
    answer:
      "The user moves through a review step, transaction proof upload, and a final exchange details page so each request is clearly documented.",
  },
  {
    question: "Can I track an old exchange later?",
    answer:
      "Yes. The homepage includes a Track Your Exchange card where users can enter their exchange ID and open the details screen directly.",
  },
];

export default function FaqPage() {
  return (
    <section className="faq-page page-section">
      <div className="container">
        <div className="faq-page__hero">
          <p className="eyebrow">Faq</p>
          <h1 className="page-heading">Common questions about exchange safety, withdrawal speed, and tracking.</h1>
          <p className="page-copy">
            These answers explain the basic flow clearly so users understand what happens before payment, after proof
            upload, and while an exchange remains pending.
          </p>
        </div>

        <div className="faq-page__list">
          {faqItems.map((item, index) => (
            <article key={item.question} className="surface-card faq-page__item">
              <span className="faq-page__index">{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h2>{item.question}</h2>
                <p>{item.answer}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
