import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { footerData } from '../data/portfolio.js';
import { getOrdinalString } from '../utils/formatters.js';
import { recordVisit } from '../utils/visitorCounter.js';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [visitorCount, setVisitorCount] = useState(null);

  useEffect(() => {
    let isMounted = true;

    recordVisit().then((totalViews) => {
      if (isMounted) setVisitorCount(totalViews);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const ordinalViews = getOrdinalString(visitorCount, '...');

  return (
    <footer className="footer space-footer" test-id="footer__container_footer">
      <div className="container footer-inner">
        <motion.div
          className="space-footer-card visitor-card"
          test-id="footer__visitor_card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6 }}
        >
          <div className="visitor-info">
            <span className="visitor-text">
              You are <strong className="visitor-highlight" test-id="footer__visitor_count">{ordinalViews}</strong> visitor to my site in {currentYear}
            </span>
          </div>
        </motion.div>

        <motion.div
          className="space-footer-card greeting-card"
          test-id="footer__greeting_card"
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: 0.15 }}
        >
          <span className="space-footer-sparkle" aria-hidden="true">🚀</span>
          <span className="single-line-greeting">
            <strong>{footerData.greeting}</strong> {footerData.greetingSub}
          </span>
        </motion.div>
      </div>
    </footer>
  );
}
