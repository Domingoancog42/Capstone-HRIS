import React from 'react';
import { Skeleton } from 'boneyard-js/react';
import { LoaderCircle } from 'lucide-react';

const dashboardLoaderBones = {
  breakpoints: {
    0: {
      width: 360,
      height: 760,
      bones: [
        { x: 0, y: 0, w: 100, h: 124, r: 26, c: true },
        { x: 5, y: 22, w: 22, h: 12, r: 999 },
        { x: 5, y: 46, w: 54, h: 28, r: 16 },
        { x: 5, y: 88, w: 72, h: 12, r: 999 },
        { x: 0, y: 148, w: 100, h: 112, r: 24, c: true },
        { x: 5, y: 170, w: 30, h: 10, r: 999 },
        { x: 5, y: 192, w: 44, h: 20, r: 14 },
        { x: 5, y: 226, w: 78, h: 11, r: 999 },
        { x: 0, y: 282, w: 100, h: 112, r: 24, c: true },
        { x: 5, y: 304, w: 28, h: 10, r: 999 },
        { x: 5, y: 326, w: 40, h: 20, r: 14 },
        { x: 5, y: 360, w: 74, h: 11, r: 999 },
        { x: 0, y: 416, w: 100, h: 112, r: 24, c: true },
        { x: 5, y: 438, w: 26, h: 10, r: 999 },
        { x: 5, y: 460, w: 48, h: 20, r: 14 },
        { x: 5, y: 494, w: 76, h: 11, r: 999 },
        { x: 0, y: 552, w: 100, h: 208, r: 26, c: true },
        { x: 5, y: 576, w: 22, h: 10, r: 999 },
        { x: 5, y: 602, w: 54, h: 18, r: 14 },
        { x: 5, y: 636, w: 90, h: 12, r: 999 },
        { x: 5, y: 662, w: 84, h: 12, r: 999 },
        { x: 5, y: 688, w: 88, h: 12, r: 999 },
      ],
    },
    900: {
      width: 900,
      height: 760,
      bones: [
        { x: 0, y: 0, w: 100, h: 148, r: 28, c: true },
        { x: 3.5, y: 26, w: 14, h: 12, r: 999 },
        { x: 3.5, y: 54, w: 32, h: 30, r: 18 },
        { x: 3.5, y: 98, w: 44, h: 12, r: 999 },
        { x: 0, y: 182, w: 31.5, h: 124, r: 24, c: true },
        { x: 3.5, y: 206, w: 10, h: 10, r: 999 },
        { x: 3.5, y: 232, w: 16, h: 24, r: 16 },
        { x: 3.5, y: 270, w: 22, h: 11, r: 999 },
        { x: 34.25, y: 182, w: 31.5, h: 124, r: 24, c: true },
        { x: 37.75, y: 206, w: 10, h: 10, r: 999 },
        { x: 37.75, y: 232, w: 16, h: 24, r: 16 },
        { x: 37.75, y: 270, w: 22, h: 11, r: 999 },
        { x: 68.5, y: 182, w: 31.5, h: 124, r: 24, c: true },
        { x: 72, y: 206, w: 10, h: 10, r: 999 },
        { x: 72, y: 232, w: 16, h: 24, r: 16 },
        { x: 72, y: 270, w: 22, h: 11, r: 999 },
        { x: 0, y: 340, w: 64, h: 420, r: 28, c: true },
        { x: 3.5, y: 366, w: 14, h: 10, r: 999 },
        { x: 3.5, y: 392, w: 24, h: 20, r: 16 },
        { x: 3.5, y: 434, w: 56, h: 12, r: 999 },
        { x: 3.5, y: 464, w: 54, h: 12, r: 999 },
        { x: 3.5, y: 494, w: 58, h: 12, r: 999 },
        { x: 3.5, y: 524, w: 52, h: 12, r: 999 },
        { x: 68, y: 340, w: 32, h: 190, r: 24, c: true },
        { x: 71.5, y: 364, w: 12, h: 10, r: 999 },
        { x: 71.5, y: 390, w: 20, h: 18, r: 14 },
        { x: 71.5, y: 430, w: 22, h: 11, r: 999 },
        { x: 71.5, y: 456, w: 18, h: 11, r: 999 },
        { x: 68, y: 570, w: 32, h: 190, r: 24, c: true },
        { x: 71.5, y: 594, w: 12, h: 10, r: 999 },
        { x: 71.5, y: 620, w: 20, h: 18, r: 14 },
        { x: 71.5, y: 660, w: 22, h: 11, r: 999 },
        { x: 71.5, y: 686, w: 18, h: 11, r: 999 },
      ],
    },
  },
};

function LoaderFixture() {
  return <div aria-hidden="true" className="dashboard-route-loader-fixture" />;
}

export default function SkeletonLoader({ loading = true }) {
  if (!loading) {
    return null;
  }

  return (
    <section
      aria-busy="true"
      aria-live="polite"
      className="dashboard-route-loader"
      role="status"
    >
      <div className="dashboard-route-loader-stage">
        <Skeleton
          animate="shimmer"
          boneClass="dashboard-route-loader-bone"
          className="dashboard-route-loader-skeleton"
          color="rgba(148, 163, 184, 0.18)"
          darkColor="rgba(148, 163, 184, 0.2)"
          initialBones={dashboardLoaderBones}
          loading={loading}
          name="dashboard-route-loader"
          stagger={45}
          transition={180}
        >
          <LoaderFixture />
        </Skeleton>

        <div className="dashboard-route-loader-status">
          <LoaderCircle
            aria-hidden="true"
            className="dashboard-route-loader-icon"
            size={34}
            strokeWidth={2.4}
          />
        </div>
      </div>
    </section>
  );
}
