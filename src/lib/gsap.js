/**
 * GSAP setup — the only place plugins are registered (same pattern as finprojukti.tech and
 * the LANGLOK site). Import gsap and its plugins from here, never from "gsap" directly.
 */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

gsap.registerPlugin(ScrollTrigger, SplitText);

// the mobile address bar showing/hiding must not re-layout every trigger
ScrollTrigger.config({ ignoreMobileResize: true });

// long, liquid eases; no overshoot
gsap.defaults({ ease: "power2.out", duration: 0.9 });

export { gsap, ScrollTrigger, SplitText };
