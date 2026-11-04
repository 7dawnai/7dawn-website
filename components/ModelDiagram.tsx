import { useTranslations } from "next-intl";
import ReasonDiagram from "./diagrams/ReasonDiagram";
import OptimizeDiagram from "./diagrams/OptimizeDiagram";
import PhysicsDiagram from "./diagrams/PhysicsDiagram";
import ExperienceDiagram from "./diagrams/ExperienceDiagram";
import ModelUpgradeDiagram from "./diagrams/ModelUpgradeDiagram";
import LineageDiagram from "./diagrams/LineageDiagram";

type Kind = "reason" | "optimize" | "physics" | "experience" | "model" | "company";

/** Mechanism diagrams for the homepage. Labels come from the dictionary; the drawing is client-side. */
export default function ModelDiagram({ kind }: { kind: Kind }) {
  const t = useTranslations("home.figures");
  const alt = t(`${kind}.alt`);
  switch (kind) {
    case "reason":
      return <ReasonDiagram alt={alt} labels={t.raw("reason.nodes") as string[]} scheduleLabel={t("reason.schedule")} />;
    case "optimize":
      return <OptimizeDiagram alt={alt} feasibleLabel={t("optimize.feasible")} optimumLabel={t("optimize.optimum")} />;
    case "physics":
      return <PhysicsDiagram alt={alt} predictLabel={t("physics.predict")} verifyLabel={t("physics.verify")} />;
    case "experience":
      return <ExperienceDiagram alt={alt} runLabels={t.raw("experience.runs") as string[]} reviewLabel={t("experience.review")} libraryLabel={t("experience.library")} />;
    case "model":
      return <ModelUpgradeDiagram alt={alt} dataLabel={t("model.data")} candidateLabel={t("model.candidate")} currentLabel={t("model.current")} passLabel={t("model.pass")} failLabel={t("model.fail")} />;
    case "company":
      return <LineageDiagram alt={alt} sources={t.raw("company.sources") as string[]} target={t("company.target")} />;
  }
}
