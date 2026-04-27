import "./TestimonialPage.css";

const testimonials = [
  {
    quote:
      "The process was very easy to understand. I could see the rate, upload my proof, and track the exchange without messaging support again and again.",
    author: "Rahul Mehta",
    role: "Regular Customer",
  },
  {
    quote:
      "What I liked most was the speed. My withdrawal moved faster than I expected, and the pending details page gave me confidence while waiting.",
    author: "Priya Nair",
    role: "Freelance Designer",
  },
  {
    quote:
      "The layout feels professional and transparent. It is much easier to trust a platform when reserves, exchange history style data, and proof flow are visible.",
    author: "Arjun Patel",
    role: "Crypto User",
  },
  {
    quote:
      "I often need INR to crypto quickly, and the two-way exchange card makes that direction clear. The steps after confirmation are also straightforward.",
    author: "Sneha Kapoor",
    role: "Remote Worker",
  },
  {
    quote:
      "The support style feels better here because the status screens explain what is happening. That reduces panic when an exchange is still under review.",
    author: "Vikram Joshi",
    role: "Small Business Owner",
  },
  {
    quote:
      "For now these are sample reviews, but the layout already looks ready for real customer feedback once the project is live.",
    author: "Aisha Khan",
    role: "Early Tester",
  },
];

export default function TestimonialPage() {
  return (
    <section className="testimonial-page page-section">
      <div className="container">
        <div className="testimonial-page__hero">
          <p className="eyebrow">Testimonials</p>
          <h1 className="page-heading">Sample customer feedback for the current exchange experience.</h1>
          <p className="page-copy">
            These are placeholder testimonials for now, but they help shape a believable trust section while the real
            product and customer feedback pipeline are still being built.
          </p>
        </div>

        <div className="testimonial-page__grid">
          {testimonials.map((testimonial) => (
            <article key={testimonial.author} className="surface-card testimonial-page__card">
              <p className="testimonial-page__stars">{"\u2605\u2605\u2605\u2605\u2605"}</p>
              <p className="testimonial-page__quote">{testimonial.quote}</p>
              <h2>{testimonial.author}</h2>
              <span>{testimonial.role}</span>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
