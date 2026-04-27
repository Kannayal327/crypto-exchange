import "./ContactPage.css";

const contactMethods = [
  { title: "Email", value: "support@inr2usdexchange.com" },
  { title: "Business hours", value: "9.00AM to 5.00PM IST" },
  { title: "Support line", value: "+91 00000 00000" },
];

export default function ContactPage() {
  return (
    <section className="contact-page page-section">
      <div className="container contact-page__layout">
        <div className="contact-page__content">
          <p className="eyebrow">Contact</p>
          <h1 className="page-heading">Keep support details on their own page, not mixed into unrelated code.</h1>
          <p className="page-copy">
            This page now has its own JSX and CSS file, which makes updates to contact information simple and safe.
          </p>

          <div className="contact-page__methods">
            {contactMethods.map((method) => (
              <article key={method.title} className="surface-card contact-page__method">
                <h2>{method.title}</h2>
                <p>{method.value}</p>
              </article>
            ))}
          </div>
        </div>

        <form className="surface-card contact-page__form">
          <h2>Send a message</h2>
          <label htmlFor="name">Name</label>
          <input id="name" type="text" placeholder="Your name" />
          <label htmlFor="email">Email</label>
          <input id="email" type="email" placeholder="Your email" />
          <label htmlFor="message">Message</label>
          <textarea id="message" rows="5" placeholder="How can we help?" />
          <button type="submit" className="primary-button">
            Submit
          </button>
        </form>
      </div>
    </section>
  );
}
