import logo from "./rtn_logo.png";

export default function Logo({ size = 64, className = "" }) {
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={logo.src} width={size} height={size} alt="Reaching the Nations AG Church" className={`object-contain ${className}`} />;
}
