/*
 * From Uiverse.io by Lissy2019 - https://uiverse.io/Lissy2019/fat-wasp-24
 * MIT License, Copyright (c) SelfMadeSystem - https://uiverse.io/SelfMadeSystem/pretty-treefrog-77, Lissy2019
 *
 * From Uiverse.io by creator1116 - https://uiverse.io/creator1116/new-shrimp-67
 * MIT License, Copyright (c) jeremyssocial (nr.bln), creator1116 (Dragon Fire)
 */

import React, { useEffect, useRef, useState } from 'react';

interface StartupBootSequenceProps {
  onStartExit?: () => void;
  onComplete: () => void;
}

type BootStage = 1 | 2;

export const StartupBootSequence: React.FC<StartupBootSequenceProps> = ({
  onStartExit,
  onComplete,
}) => {
  const [stage, setStage] = useState<BootStage>(1);
  const [exiting, setExiting] = useState(false);
  const onStartExitRef = useRef(onStartExit);
  onStartExitRef.current = onStartExit;
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const t1 = window.setTimeout(() => setStage(2), 2500);
    const t2 = window.setTimeout(() => {
      setExiting(true);
      onStartExitRef.current?.();
    }, 5400);
    const t3 = window.setTimeout(() => onCompleteRef.current(), 5900);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  return (
    <div
      className={`fixed inset-0 z-[100] bg-[#0b0d10] text-white flex flex-col items-center justify-center p-6 transition-opacity duration-500 ${
        exiting ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
      aria-live="polite"
      aria-label="Axion startup loader"
    >
      <div className="flex items-center justify-center min-h-[180px]">
        {/* Stage 1: Lissy2019 SVG Letter Loader (AXION) */}
        {stage === 1 && (
          <div className="lissy-loader">
            <svg height="0" width="0" viewBox="0 0 100 100" className="absolute">
              <defs xmlns="http://www.w3.org/2000/svg">
                <linearGradient
                  gradientUnits="userSpaceOnUse"
                  y2="2"
                  x2="0"
                  y1="62"
                  x1="0"
                  id="lissy-grad-b"
                >
                  <stop stopColor="#0369a1" />
                  <stop stopColor="#67e8f9" offset="1.5" />
                </linearGradient>
                <linearGradient
                  gradientUnits="userSpaceOnUse"
                  y2="0"
                  x2="0"
                  y1="64"
                  x1="0"
                  id="lissy-grad-c"
                >
                  <stop stopColor="#0369a1" />
                  <stop stopColor="#22d3ee" offset="1" />
                  <animateTransform
                    repeatCount="indefinite"
                    keySplines=".42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1;.42,0,.58,1"
                    keyTimes="0; 0.125; 0.25; 0.375; 0.5; 0.625; 0.75; 0.875; 1"
                    dur="8s"
                    values="0 32 32;-270 32 32;-270 32 32;-540 32 32;-540 32 32;-810 32 32;-810 32 32;-1080 32 32;-1080 32 32"
                    type="rotate"
                    attributeName="gradientTransform"
                  />
                </linearGradient>
                <linearGradient
                  gradientUnits="userSpaceOnUse"
                  y2="2"
                  x2="0"
                  y1="62"
                  x1="0"
                  id="lissy-grad-d"
                >
                  <stop stopColor="#38bdf8" />
                  <stop stopColor="#075985" offset="1.5" />
                </linearGradient>
              </defs>
            </svg>

            {/* A */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 100 100"
              width="100"
              height="100"
              className="inline-block w-14 h-14 sm:w-20 sm:h-20 md:w-[100px] md:h-[100px]"
            >
              <path
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="10"
                stroke="url(#lissy-grad-b)"
                d="M 20,85 L 50,17 L 80,85 M 31,62 L 69,62"
                className="lissy-dash"
                id="axion-A"
                pathLength={360}
              />
            </svg>

            {/* X */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 100 100"
              width="100"
              height="100"
              className="inline-block w-14 h-14 sm:w-20 sm:h-20 md:w-[100px] md:h-[100px]"
            >
              <path
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="10"
                stroke="url(#lissy-grad-d)"
                d="M 22,19 L 78,84 M 78,19 L 22,84"
                className="lissy-dash"
                id="axion-X"
                pathLength={360}
              />
            </svg>

            {/* I */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 100 100"
              width="100"
              height="100"
              className="inline-block w-14 h-14 sm:w-20 sm:h-20 md:w-[100px] md:h-[100px]"
            >
              <path
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="10"
                stroke="url(#lissy-grad-b)"
                d="M 28,19 L 72,19 M 50,19 L 50,84 M 28,84 L 72,84"
                className="lissy-dash"
                id="axion-I"
                pathLength={360}
              />
            </svg>

            {/* O */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 100 100"
              width="100"
              height="100"
              className="inline-block w-14 h-14 sm:w-20 sm:h-20 md:w-[100px] md:h-[100px]"
            >
              <path
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="11"
                stroke="url(#lissy-grad-c)"
                d="M 50,15 A 35,35 0 0 1 85,50 A 35,35 0 0 1 50,85 A 35,35 0 0 1 15,50 A 35,35 0 0 1 50,15 Z"
                className="lissy-spin"
                id="axion-O"
                pathLength={360}
              />
            </svg>

            {/* N */}
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 100 100"
              width="100"
              height="100"
              className="inline-block w-14 h-14 sm:w-20 sm:h-20 md:w-[100px] md:h-[100px]"
            >
              <path
                strokeLinejoin="round"
                strokeLinecap="round"
                strokeWidth="10"
                stroke="url(#lissy-grad-d)"
                d="M 22,84 L 22,19 L 78,84 L 78,19"
                className="lissy-dash"
                id="axion-N"
                pathLength={360}
              />
            </svg>
          </div>
        )}

        {/* Stage 2: creator1116 Terminal Loader */}
        {stage === 2 && (
          <div className="df-terminal-loader">
            <div className="df-terminal-header">
              <div className="df-terminal-title">Status</div>
              <div className="df-terminal-controls">
                <div className="df-control df-close" />
                <div className="df-control df-minimize" />
                <div className="df-control df-maximize" />
              </div>
            </div>
            <div className="df-terminal-text">please wait...</div>
          </div>
        )}
      </div>

      <button
        type="button"
        onClick={() => {
          setExiting(true);
          onStartExitRef.current?.();
          window.setTimeout(() => onCompleteRef.current(), 500);
        }}
        className="fixed bottom-5 right-5 text-[11px] font-mono text-zinc-500 hover:text-zinc-200 px-2.5 py-1 rounded border border-zinc-800 hover:border-zinc-600 transition-colors cursor-pointer"
      >
        Skip
      </button>
    </div>
  );
};
