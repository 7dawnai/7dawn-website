import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import Hero from "./Hero";
import EngineeringStory from "./EngineeringStory";
import ModelDiagram from "./ModelDiagram";
import CTAContact from "./CTAContact";
import SectionHeader from "./SectionHeader";
import ScrollReveal from "./ScrollReveal";
import SpotlightCard from "./SpotlightCard";
import FilmPlayer from "./FilmPlayer";
import styles from "./HomeContent.module.css";

export default function HomeContent() {
  const t = useTranslations("home");
  const locale = useLocale();
  const sectionClass = "relative border-t border-white/10 px-6 py-20 md:px-12 md:py-32";
  const cardClass = "flex h-full flex-col border border-white/10 bg-white/[0.03] p-7 md:p-10";

  return (
    <main className={styles.main}>
      <Hero />
      <EngineeringStory />

      <section id="platform" className={sectionClass} aria-label={t("technology.label")}>
        <div className="mx-auto max-w-[1280px]">
          <ScrollReveal>
            <SectionHeader idx="/platform" kicker="PLATFORM" title={t("technology.title")} lead={t("technology.description")} />
          </ScrollReveal>
          <ScrollReveal>
            <div className="grid gap-5 md:grid-cols-3">
              {(["reason", "optimize", "physics"] as const).map((key) => (
                <SpotlightCard as="article" key={key} className={cardClass}>
                  <div className={styles.cardFigure}><ModelDiagram kind={key} /></div>
                  <p className={styles.eyebrow}>{t(`technology.${key}.tag`)}</p>
                  <h3 className="mt-4 font-mono text-2xl font-light leading-snug">{t(`technology.${key}.title`)}</h3>
                  <p className="mt-5 text-[15px] leading-relaxed text-white/70">{t(`technology.${key}.description`)}</p>
                  <div className={styles.modelIO}><span>{t("technology.input")}</span><p>{t(`technology.${key}.input`)}</p><span>{t("technology.output")}</span><p>{t(`technology.${key}.output`)}</p></div>
                  <p className="mt-6 text-xs leading-relaxed text-white/50">{t(`technology.${key}.boundary`)}</p>
                </SpotlightCard>
              ))}
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section id="products" className={sectionClass} aria-label={t("products.label")}>
        <div className="mx-auto max-w-[1280px]">
          <ScrollReveal>
            <SectionHeader idx="/products" kicker="PRODUCT" title={t("products.title")} lead={t("products.description")} />
          </ScrollReveal>
          <ScrollReveal>
            <div className="grid gap-5 md:grid-cols-2">
              {(["aboard", "studio"] as const).map((key) => (
                <SpotlightCard key={key} as="article" className={cardClass}>
                  <span className="font-mono text-[10px] uppercase tracking-[2px] text-white/50">{t(`products.${key}.role`)}</span>
                  <h3 className="mt-4 font-mono text-3xl font-light tracking-[-0.01em] md:text-4xl">{key === "studio" ? "3studio" : t("products.aboard.name")}</h3>
                  <p className="mt-5 max-w-[60ch] text-[15px] leading-relaxed text-white/70 md:text-base">{t(`products.${key}.description`)}</p>
                  <div className={styles.productDetails}>
                    {[0, 1, 2].map((i) => (
                      <div key={i}><span>0{i + 1}</span><div><h4>{t(`products.${key}.features.${i}.title`)}</h4><p>{t(`products.${key}.features.${i}.detail`)}</p></div></div>
                    ))}
                  </div>
                </SpotlightCard>
              ))}
            </div>
            <div className={styles.integrations}>
              <div><p className={styles.eyebrow}>ENGINEERING TOOLCHAIN</p><h3>{t("technology.toolsLabel")}</h3></div>
              <div className={styles.toolGrid}>
                {([['MATLAB / Simulink', 'matlab'], ['STK', 'stk'], ['Ansys', 'ansys'], ['Creo', 'creo'], ['HyperMesh', 'hypermesh'], ['Nastran', 'nastran']] as const).map(([name, slug], i) => (
                  <Link key={slug} href={`/${locale}/docs/guides/${slug}`}><strong>{name}</strong><span>{t(`technology.toolRoles.${i}`)}<i aria-hidden="true">↗</i></span></Link>
                ))}
              </div>
              <p className="mt-5 text-xs leading-relaxed text-white/50">{t("technology.toolsNote")}</p>
            </div>
            <div className="mt-10 flex flex-wrap items-center justify-between gap-5 border-t border-white/10 pt-6">
              <p className="text-sm leading-relaxed text-white/50">{t("products.feedback")}</p>
              <Link className="btn btn-secondary" href={`/${locale}/docs`}>{t("products.docs")}</Link>
            </div>
          </ScrollReveal>
        </div>
      </section>

      <section id="industries" className={sectionClass} aria-label={t("solutions.label")}>
        <div className="mx-auto max-w-[1280px]">
          <ScrollReveal>
            <SectionHeader idx="/solutions" kicker="SOLUTIONS" title={t("solutions.title")} lead={t("solutions.description")} />
          </ScrollReveal>
          <div className="grid gap-8 md:grid-cols-2">
            {(["engineering", "supply"] as const).map((key) => (
              <ScrollReveal key={key}>
                <article id={key === "engineering" ? "engineering" : "supply-chain"}>
                  <div className="mb-6 flex flex-wrap items-baseline justify-between gap-3">
                    <h3 className="font-mono text-2xl font-light md:text-3xl">{t(`${key}.name`)}</h3>
                    <span className="font-mono text-[10px] tracking-[1px] text-white/50">{t(`${key}.type`)}</span>
                  </div>
                  <FilmPlayer
                    src={`/media/${key}.mp4`}
                    poster={`/images/home/${key}-film.jpg`}
                    title={t(`${key}.name`)}
                    duration={key === "engineering" ? "04:11" : "01:34"}
                    playLabel={t("video.play")}
                    resumeLabel={t("video.resume")}
                    replayLabel={t("video.replay")}
                    pauseLabel={t("video.pause")}
                    errorLabel={t("video.error")}
                    openLabel={t("video.open")}
                  />
                  <div className="pt-7">
                    <h4 className="mb-4 text-xl font-light leading-relaxed">{t(`${key}.title`)}</h4>
                    <p className="max-w-[55ch] text-[15px] leading-relaxed text-white/70">{t(`${key}.description`)}</p>
                    <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-3 font-mono text-xs text-white/70">
                      {[0, 1, 2].map((i) => <li key={i}>{t(`${key}.outputs.${i}`)}</li>)}
                    </ul>
                    <p className="mt-6 text-xs leading-relaxed text-white/50">{t(`${key}.note`)}</p>
                    <a className="btn btn-secondary mt-7" href={`mailto:contact@7dawn.ai?subject=${encodeURIComponent(t(`${key}.subject`))}`}>{t(`${key}.contact`)}</a>
                  </div>
                </article>
              </ScrollReveal>
            ))}
          </div>
        </div>
      </section>

      <section className={`${sectionClass} section-dark`} aria-label={t("learning.label")}>
        <div className="mx-auto max-w-[1280px]">
          <ScrollReveal>
            <SectionHeader idx="/evolution" kicker="EVOLUTION" title={t("learning.title")} lead={t("learning.description")} />
          </ScrollReveal>
          <ScrollReveal>
            <div className="grid gap-5 md:grid-cols-2">
              {(["experience", "model"] as const).map((key) => (
                <SpotlightCard key={key} className={cardClass}>
                  <div className={styles.cardFigure}><ModelDiagram kind={key} /></div>
                  <p className="font-mono text-[10px] tracking-[2px] text-white/50">{t(`learning.${key}.note`)}</p>
                  <h3 className="mt-4 font-mono text-2xl font-light">{t(`learning.${key}.title`)}</h3>
                  <ol className={styles.learningSteps}>
                    {[0, 1, 2].map((i) => <li key={i}><span aria-hidden="true" />{t(`learning.${key}.steps.${i}`)}</li>)}
                  </ol>
                </SpotlightCard>
              ))}
            </div>
            <p className="mt-7 text-xs leading-relaxed text-white/50">{t("learning.boundary")}</p>
          </ScrollReveal>
        </div>
      </section>

      <section id="company" className={sectionClass} aria-label={t("company.label")}>
        <div className="mx-auto max-w-[1280px]">
          <ScrollReveal>
            <div className={styles.companyLayout}>
              <div><p className={styles.eyebrow}>COMPANY / 7DAWN</p><h2>{t("company.titleBefore")}<br />{t("company.titleAfter")}</h2><p>{t("company.description")}</p></div>
              <ModelDiagram kind="company" />
            </div>
          </ScrollReveal>
        </div>
      </section>
      <CTAContact />
    </main>
  );
}
