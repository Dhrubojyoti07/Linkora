import React, { Suspense, useEffect, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import { UrlShortenFallback } from './UrlShortenFallback';
import { WebGLErrorBoundary, canUseWebGL } from './WebGLErrorBoundary';

const LazyShortenUrl3DScene = React.lazy(() => import('./ShortenUrl3DScene'));

interface UrlShorten3DOverlayProps {
  stage: 'transforming' | 'success';
  longUrl: string;
  shortUrl?: string;
  onSuccessAnimationComplete: () => void;
}

export function UrlShorten3DOverlay({
  stage,
  longUrl,
  shortUrl,
  onSuccessAnimationComplete,
}: UrlShorten3DOverlayProps) {
  const prefersReducedMotion = useReducedMotion();
  const [isMobileViewport, setIsMobileViewport] = useState(false);
  const [webglReady, setWebglReady] = useState(true);

  useEffect(() => {
    setWebglReady(canUseWebGL());
    const checkViewport = () => {
      setIsMobileViewport(window.innerWidth < 640);
    };
    checkViewport();
    window.addEventListener('resize', checkViewport);
    return () => window.removeEventListener('resize', checkViewport);
  }, []);

  const useFallback = Boolean(prefersReducedMotion) || isMobileViewport || !webglReady;

  // On fallback mode, trigger completion cleanly after brief success hold
  useEffect(() => {
    if (!useFallback || stage !== 'success') return;
    const timer = setTimeout(
      () => onSuccessAnimationComplete(),
      prefersReducedMotion ? 250 : 2200
    );
    return () => clearTimeout(timer);
  }, [useFallback, stage, prefersReducedMotion, onSuccessAnimationComplete]);

  const fallbackNode = (
    <UrlShortenFallback stage={stage} longUrl={longUrl} shortUrl={shortUrl} />
  );

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: 'auto' }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="mt-4 overflow-hidden"
    >
      {useFallback ? (
        fallbackNode
      ) : (
        <WebGLErrorBoundary fallback={fallbackNode}>
          <Suspense fallback={fallbackNode}>
            <LazyShortenUrl3DScene
              stage={stage}
              longUrl={longUrl}
              shortUrl={shortUrl}
              onSuccessAnimationComplete={onSuccessAnimationComplete}
            />
          </Suspense>
        </WebGLErrorBoundary>
      )}
    </motion.div>
  );
}
