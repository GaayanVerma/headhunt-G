import { Icon } from "@/components/ui/Icon";

/** Band 3 — Vision ‖ Mission, two condensed statements on the dark panel. */
export function VisionMissionSection() {
  return (
    <section
      className="mk-band mk-band--dark mk-band--photo"
      style={{ ["--mk-bg"]: "url('/vision.webp')" } as React.CSSProperties}
      aria-labelledby="vision-heading"
    >
      <div className="mk-inner mk-cols">
        <div className="mk-vm-block">
          <p className="kicker" id="vision-heading">
            Vision Statement
          </p>
          <p className="mk-vm-statement">
            Build the talent infrastructure of the 22nd century.
          </p>
        </div>

        <div className="mk-vm-block">
          <div className="mk-vm-head">
            <p className="kicker">Mission Statement</p>
            <span className="mk-vm-toggle" aria-hidden="true">
              <Icon name="plus" size={12} />
            </span>
          </div>
          <p className="mk-vm-statement">
            Accelerate startup growth by helping founders identify, evaluate, and
            access the people most capable of creating disproportionate value.
          </p>
        </div>
      </div>
    </section>
  );
}
