import Link from "next/link";
import { ArrowLeft, BadgeCheck, CheckCircle2, GraduationCap, ShieldCheck } from "lucide-react";
import QRCode from "qrcode";
import PrintButton from "@/components/PrintButton";

export default async function VerifyCertificate({ params }: { params: Promise<{ certificateId: string }> }) {
  const { certificateId } = await params;
  const valid = certificateId === "PR-2026-CN-8F3A91D2C04B71A09E61B3D0";
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";
  const qrData = valid ? await QRCode.toDataURL(`${siteUrl}/verify/${certificateId}`, { width: 160, margin: 1, color: { dark: "#173d2e", light: "#ffffff" } }) : "";

  return (
    <main className="public-page certificate-page">
      <div className="public-nav">
        <Link href="/" className="brand"><span className="brandmark"><ShieldCheck size={18}/></span><span>pramana.</span></Link>
        <Link href="/" className="text-btn"><ArrowLeft size={13}/> Back to Pramana</Link>
      </div>
      <div className="certificate-wrap">
        {valid ? (
          <article className="certificate-card">
            <div className="certificate-top">
              <div className="certificate-seal"><GraduationCap size={24}/></div>
              <span className="badge"><CheckCircle2 size={12}/> VERIFIED CERTIFICATE</span>
              <div className="eyebrow">AMRITA VISHWA VIDYAPEETHAM · PRAMANA</div>
              <h1>Certificate of<br/><em>Internship Completion</em></h1>
              <p className="certificate-intro">This certifies that</p>
              <h2>Arjun Menon</h2>
              <p className="certificate-body">successfully completed a 12-week internship as a <strong>Web3 Frontend Intern</strong> at <strong>ChainNova</strong>, contributing to the ChainNova analytics dashboard and responsive wallet experience.</p>
            </div>
            <div className="certificate-details">
              <div><span>DEPARTMENT</span><strong>Artificial Intelligence & ML</strong></div>
              <div><span>DURATION</span><strong>12 weeks · Feb–May 2026</strong></div>
              <div><span>MENTOR</span><strong>Riya Sharma · Co-founder</strong></div>
              <div><span>ISSUED</span><strong>May 30, 2026</strong></div>
            </div>
            <div className="certificate-bottom">
              <div><span>VERIFICATION ID</span><strong>{certificateId}</strong><small>Verify at {siteUrl}/verify/{certificateId}</small></div>
              <img className="certificate-qr" src={qrData} alt={`QR code verifying certificate ${certificateId}`}/>
              <PrintButton label="Print or save PDF"/>
            </div>
          </article>
        ) : (
          <article className="certificate-card certificate-invalid">
            <div className="certificate-seal invalid"><ShieldCheck size={22}/></div>
            <span className="badge neutral">CERTIFICATE NOT FOUND</span>
            <h1>We couldn’t verify this certificate.</h1>
            <p>Check the certificate ID and try again. Only certificates issued through Pramana appear here.</p>
            <Link href="/" className="btn">Return to Pramana</Link>
          </article>
        )}
      </div>
      <footer className="public-footer">Certificates are verifiable by ID. Pramana · Amrita</footer>
    </main>
  );
}
