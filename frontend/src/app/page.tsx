import { Benefits } from '@/components/landing/Benefits';
import { CategoriesGrid } from '@/components/landing/CategoriesGrid';
import { FeaturedOpportunities } from '@/components/landing/FeaturedOpportunities';
import { FinalCTA } from '@/components/landing/FinalCTA';
import { Footer } from '@/components/landing/Footer';
import { Hero } from '@/components/landing/Hero';
import { HowItWorks } from '@/components/landing/HowItWorks';
import { Pillars } from '@/components/landing/Pillars';
import { Sources } from '@/components/landing/Sources';

export default function LandingPage() {
  return (
    <>
      <Hero />
      <Pillars />
      <CategoriesGrid />
      <FeaturedOpportunities />
      <HowItWorks />
      <Benefits />
      <Sources />
      <FinalCTA />
      <Footer />
    </>
  );
}
