import { useEffect, useState } from 'react';

interface WelcomeScreenProps {
  onComplete: () => void;
}

export function WelcomeScreen({ onComplete }: WelcomeScreenProps) {
  const [fadingOut, setFadingOut] = useState(false);

  useEffect(() => {
    const fadeTimer = window.setTimeout(() => {
      setFadingOut(true);
    }, 1350);

    const doneTimer = window.setTimeout(() => {
      onComplete();
    }, 1700);

    return () => {
      window.clearTimeout(fadeTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onComplete]);

  return (
    <div
      className={`splash-overlay ${fadingOut ? 'is-exiting' : ''}`}
      onClick={() => {
        setFadingOut(true);
        window.setTimeout(onComplete, 220);
      }}
      role="status"
      aria-label="در حال ورود به EMS by NEG"
    >
      <div className="splash-center">
        <div className="splash-ring-wrap">
          <span className="splash-ring" />
          <div className="splash-logo-card">
            <img src="./logo.png" alt="EMS by NEG" className="splash-logo-img" />
          </div>
        </div>

        <div className="splash-brand" dir="ltr">
          EMS by NEG
        </div>

        <div className="splash-progress-track">
          <div className="splash-progress-bar" />
        </div>
      </div>
    </div>
  );
}
