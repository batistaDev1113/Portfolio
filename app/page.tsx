import dynamic from 'next/dynamic';
import Hero from '../components/Hero';
import Navigation from '../components/Navigation';
import Projects from '../components/Projects';
import ScrollReveal from '../components/ScrollReveal';
import ScrollToHash from '../components/ScrollToHash';
import Toolbox from '../components/Toolbox';

const ContactForm = dynamic(() => import('../components/ContactForm'));
const FooterComponent = dynamic(() => import('../components/FooterComponent'));

export default function Home() {
  return (
    <main
      id='main-content'
      tabIndex={-1}
      className='flex min-h-screen flex-col items-center w-full scroll-smooth dark:bg-night'
    >
      <ScrollToHash />
      <ScrollReveal />
      {/* Full-page wrapper: the nav is sticky within it, so it stays pinned
          for the whole scroll. At the top of the page it is transparent and
          sits over the (dark, in both themes) hero; once scrolled it frosts
          to the theme surface. */}
      <div className='relative w-full'>
        <Navigation />
        {/* First viewport: hero pulled up so it sits behind the nav strip
            (nav is transparent at the top and shares the hero surface).

            The pull must equal the nav's real height, not a rounded guess.
            The nav is 67.25px from `sm` up (24px of py-3 plus 42.25px of
            content, because the brand anchor is inline and adds 5.75px of
            baseline space around its 36.5px span). Below `sm` the
            "Senior Frontend Engineer" subtitle is hidden, so the nav drops to
            65px. A single `-mt-16` (64px) matched neither, leaving a strip of
            page background above the hero gradient that showed as a white
            sliver in light mode.

            If the nav's padding or brand size changes, re-measure and update
            these two values. */}
        <div className='relative w-full -mt-[65px] min-h-[calc(100vh+65px)] sm:-mt-[67.25px] sm:min-h-[calc(100vh+67.25px)]'>
          <div className='absolute inset-0 z-50'>
            <Hero />
          </div>
          {/* Curved seam: the light content below "dips" up into the dark hero */}
          <div
            aria-hidden='true'
            className='absolute bottom-0 inset-x-0 z-40 h-16 sm:h-20 lg:h-24 bg-light-surface dark:bg-night rounded-t-[100%] pointer-events-none'
          />
        </div>
        <Toolbox />
        <Projects />
        <ContactForm />
        <FooterComponent />
      </div>
    </main>
  );
}
