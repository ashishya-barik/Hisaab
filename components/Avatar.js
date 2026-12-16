// Profile photo, or the initials when there is no photo.
export default function Avatar({ profile, size = 40 }) {
  const initials = (profile.name || '?').trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join('').toUpperCase();
  const style = { width: size, height: size, fontSize: size * 0.38 };
  return profile.photo
    ? <img className="avatar" style={style} src={profile.photo} alt="" />
    : <span className="avatar" style={style} aria-hidden="true">{initials}</span>;
}
