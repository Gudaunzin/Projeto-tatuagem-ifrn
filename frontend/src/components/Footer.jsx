export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="container footer-inner">
        <div className="brand-title">
          Newgate <em>Tattoo&apos;s</em>
        </div>
        <p className="footer-copy">
          Agende pelo site &nbsp;•&nbsp; Acompanhe pelo WhatsApp &nbsp;•&nbsp; ©{' '}
          {new Date().getFullYear()}
        </p>
      </div>
    </footer>
  );
}