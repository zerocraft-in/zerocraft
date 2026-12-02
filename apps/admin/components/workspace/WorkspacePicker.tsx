"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { motion, MotionConfig, type Variants } from "framer-motion";
import { ArrowRight, SquaresFour, Storefront } from "@phosphor-icons/react";

import { UserMenu } from "@/components/ui/UserMenu";
import "../../styles/workspace.css";
import { ZerocraftLogo } from "@/components/ui/ZerocraftLogo";

type WorkspacePickerProps = {
  email: string;
  studio: { clients: number; invoices: number; posts: number };
  store: { products: number; orders: number; customers: number };
};

const EASE = [0.22, 1, 0.36, 1] as const;

const container: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.08, delayChildren: 0.05 } },
};

const rise: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

// Cards reuse `rise` and add a hover state that lifts them.
const cardVariants: Variants = {
  ...rise,
  hover: { y: -1, transition: { duration: 0.2, ease: "easeOut" } },
};

const arrowVariants: Variants = {
  hover: { x: 4, transition: { duration: 0.2, ease: "easeOut" } },
};

type CardProps = {
  href: string;
  tone: "studio" | "store";
  icon: ReactNode;
  title: string;
  stats: { label: string; value: number }[];
};

function WorkspaceCard({ href, tone, icon, title, stats }: CardProps) {
  return (
    <motion.div className="ws-card-wrap">
      <Link href={href} className={`ws-card ws-card--${tone}`}>
        <span className="ws-card__chip">{icon}</span>

        <span className="ws-card__text">
          <span className="ws-card__title">{title}</span>
          <span className="ws-card__sub">
            {stats.map((s) => `${s.value} ${s.label}`).join(" · ")}
          </span>
        </span>

        <motion.span className="ws-card__arrow" variants={arrowVariants}>
          <ArrowRight size={16} aria-hidden="true" />
        </motion.span>
      </Link>
    </motion.div>
  );
}

/**
 * Workspace picker — the front door of the admin.
 *
 * Two workspaces, deliberately asymmetric: Studio is the ink-dark card,
 * Store is the light one. Styles live in styles/workspace.css and read
 * everything else from styles/tokens.css.
 */
export function WorkspacePicker({
  email,
  studio,
  store,
}: WorkspacePickerProps) {
  return (
    <MotionConfig reducedMotion="user">
      <div className="ws-root">
        <motion.header
          className="ws-header"
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: EASE }}
        >
          <div className="ws-header__inner">
            <Link href="/" className="ws-brand" aria-label="Zerocraft">
              <ZerocraftLogo size={24} className="ws-brand__mark" />
            </Link>

            <UserMenu email={email} />
          </div>
        </motion.header>

        <main className="ws-main">
          <div className="ws-main__grid" aria-hidden="true" />

          <motion.div
            className="ws-main__inner"
            variants={container}
            initial="hidden"
            animate="show"
          >
            <motion.h1 className="ws-title" variants={rise}>
              Where are we working today?
            </motion.h1>
            <motion.p className="ws-lede" variants={rise}>
              Studio runs clients, publishing and invoices. Store runs products,
              orders and stock.
            </motion.p>

            <motion.div className="ws-grid" variants={rise}>
              <WorkspaceCard
                href="/studio/dashboard"
                tone="studio"
                icon={
                  <SquaresFour size={18} weight="fill" aria-hidden="true" />
                }
                title="Studio"
                stats={[
                  { label: "Clients", value: studio.clients },
                  { label: "Open invoices", value: studio.invoices },
                  { label: "Posts live", value: studio.posts },
                ]}
              />

              <WorkspaceCard
                href="/store/dashboard"
                tone="store"
                icon={<Storefront size={18} weight="fill" aria-hidden="true" />}
                title="Store"
                stats={[
                  { label: "Products", value: store.products },
                  { label: "Orders", value: store.orders },
                  { label: "Customers", value: store.customers },
                ]}
              />
            </motion.div>
          </motion.div>
        </main>
      </div>
    </MotionConfig>
  );
}
