import Script from "next/script";
import { Analytics } from "@vercel/analytics/next";
import { SpeedInsights } from "@vercel/speed-insights/next";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import DoorwayLight from "@/components/DoorwayLight";
import GoogleAnalytics from "@/components/GoogleAnalytics";
import { dsFonts } from "@/lib/designSystem";
import { PUSH_IN_QUEUE_SCRIPT } from "@/lib/pushInQueue";

const clarityId =
  process.env.NODE_ENV === "production"
    ? process.env.NEXT_PUBLIC_CLARITY_ID ?? "x92u1z1noe"
    : undefined;

const gaMeasurementId =
  process.env.NODE_ENV === "production"
    ? process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID ?? "G-1R06L77GYL"
    : undefined;

export const metadata = {
  title: "Yen Huang | Product Designer",
  description: "Portfolio of Yen Huang, a Product Designer based in New York.",
  icons: {
    icon: [
      {
        url: "/favicon.png",
        sizes: "32x32",
        type: "image/png",
      },
    ],
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      className={`${dsFonts.body.variable} ${dsFonts.display.variable} h-full antialiased`}
    >
      {/* Extensions like Grammarly add attributes to <body> before hydration. */}
      <body
        className={`${dsFonts.body.className} min-h-full flex flex-col`}
        suppressHydrationWarning
      >
        {/* Homepage only: remembers a scroll made before the app's scripts are ready. */}
        <Script id="pushin-queue" strategy="beforeInteractive">
          {PUSH_IN_QUEUE_SCRIPT}
        </Script>
        <Navbar />
        {children}
        <Footer />
        <DoorwayLight />
        <Analytics />
        <SpeedInsights />
        <GoogleAnalytics measurementId={gaMeasurementId} />
        {clarityId ? (
          <Script id="microsoft-clarity" strategy="afterInteractive">
            {`(function(c,l,a,r,i,t,y){
        c[a]=c[a]||function(){(c[a].q=c[a].q||[]).push(arguments)};
        t=l.createElement(r);t.async=1;t.src="https://www.clarity.ms/tag/"+i;
        y=l.getElementsByTagName(r)[0];y.parentNode.insertBefore(t,y);
    })(window, document, "clarity", "script", "${clarityId}");`}
          </Script>
        ) : null}
      </body>
    </html>
  );
}
