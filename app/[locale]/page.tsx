import { setRequestLocale } from "next-intl/server";
import Nav from "@/components/Nav";
import HomeContent from "@/components/HomeContent";
import styles from "@/components/HomeContent.module.css";
import Footer from "@/components/Footer";

export default async function Home({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  setRequestLocale(locale);

  return (
    <div className={styles.site}>
      <Nav />
      <HomeContent />
      <Footer />
    </div>
  );
}
