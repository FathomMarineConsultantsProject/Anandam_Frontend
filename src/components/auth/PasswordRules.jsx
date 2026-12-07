import { passwordChecks } from "../../utils/validation";
import "../../styles/otp-step.css";

export default function PasswordRules({ value, id }) {
  return (
    <ul className="password-rules" id={id} aria-label="Password requirements">
      {passwordChecks(value).map((rule) => (
        <li key={rule.id} className={rule.met ? "is-met" : ""}>
          <span className="visually-hidden">{rule.met ? "Met: " : "Not yet: "}</span>{rule.label}
        </li>
      ))}
    </ul>
  );
}
