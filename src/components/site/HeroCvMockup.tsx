import { Check, FileText, PenLine, Sparkles } from "lucide-react";

/**
 * A lightweight, CSS-animated office scene. The sample CV is illustrative only:
 * no user data, network requests or canvas animation are involved.
 */
export function HeroCvMockup() {
  return (
    <div
      role="img"
      aria-label="Animated office workspace: a CV page rises above a computer, with paper, a pen and a pencil on the desk"
      className="office-scene"
    >
      <div className="office-scene__halo" />
      <div className="office-scene__orbit office-scene__orbit--one" />
      <div className="office-scene__orbit office-scene__orbit--two" />

      <div className="office-monitor">
        <div className="office-monitor__screen">
          <div className="office-monitor__topbar">
            <span className="office-monitor__dots">
              <i />
              <i />
              <i />
            </span>
            <span>nextstep / studio</span>
            <span className="office-monitor__online">● Live preview</span>
          </div>
          <div className="office-monitor__workspace">
            <div className="office-monitor__sidebar">
              <span className="office-monitor__side-title">YOUR WORKSPACE</span>
              <span className="office-monitor__side-row office-monitor__side-row--active">
                <FileText size={13} /> My CV
              </span>
              <span className="office-monitor__side-row">
                <PenLine size={13} /> Edit content
              </span>
              <span className="office-monitor__side-row">
                <Sparkles size={13} /> AI insights
              </span>
              <div className="office-monitor__sidebar-meter">
                <span />
              </div>
              <span className="office-monitor__side-caption">Almost ready to apply</span>
            </div>
            <div className="office-monitor__canvas">
              <span className="office-monitor__canvas-label">A BETTER FIRST IMPRESSION</span>
              <span className="office-monitor__canvas-line office-monitor__canvas-line--long" />
              <span className="office-monitor__canvas-line" />
              <span className="office-monitor__canvas-line office-monitor__canvas-line--short" />
              <span className="office-monitor__canvas-glow" />
            </div>
          </div>
        </div>
        <div className="office-monitor__chin">
          <span />
        </div>
        <div className="office-monitor__stand" />
        <div className="office-monitor__foot" />
      </div>

      <div className="office-sheet office-sheet--back" />
      <div className="office-cv">
        <div className="office-cv__topline">
          <span>CURRICULUM VITAE</span>
          <span>01 / 01</span>
        </div>
        <div className="office-cv__name">Alex Morgan</div>
        <div className="office-cv__role">Product Designer · London, UK</div>
        <div className="office-cv__rule" />
        <div className="office-cv__section">PROFILE</div>
        <div className="office-cv__line office-cv__line--wide" />
        <div className="office-cv__line" />
        <div className="office-cv__line office-cv__line--medium" />
        <div className="office-cv__section office-cv__section--second">EXPERIENCE</div>
        <div className="office-cv__job">
          <span>Senior Product Designer</span>
          <span>2022 — NOW</span>
        </div>
        <div className="office-cv__line office-cv__line--wide" />
        <div className="office-cv__line office-cv__line--medium" />
        <div className="office-cv__line" />
        <div className="office-cv__section office-cv__section--second">SKILLS</div>
        <div className="office-cv__skills">
          <span>Strategy</span>
          <span>Research</span>
          <span>Design</span>
        </div>
        <div className="office-cv__stamp">
          <Check size={11} strokeWidth={3} /> ATS READY
        </div>
      </div>
      <div className="office-scan" />

      <div className="office-insight office-insight--score">
        <span className="office-insight__icon">
          <Sparkles size={15} />
        </span>
        <span>
          <strong>Looking sharp</strong>
          <small>ATS score 92 / 100</small>
        </span>
      </div>
      <div className="office-insight office-insight--ready">
        <span className="office-insight__check">
          <Check size={13} strokeWidth={3} />
        </span>
        <span>Ready for your next step</span>
      </div>

      <div className="office-desk">
        <div className="office-desk__edge" />
        <div className="office-keyboard">
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
          <span />
        </div>
        <div className="office-pencil">
          <span />
        </div>
        <div className="office-pen">
          <span />
        </div>
        <div className="office-notepad">
          <span />
          <span />
          <span />
        </div>
        <div className="office-mug">
          <span />
        </div>
      </div>
    </div>
  );
}
