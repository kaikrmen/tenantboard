import { useWords } from '../language.js';

export function Footer() {
  const words = useWords();
  return (
    <footer className="made-by">
      <p>{words.madeBy}</p>
      <ul>
        <li>
          <a href="https://github.com/kaikrmen">GitHub</a>
        </li>
        <li>
          <a href="https://www.linkedin.com/in/krmenkashi">LinkedIn</a>
        </li>
        <li>
          <a href="https://github.com/kaikrmen/tenantboard">{words.source}</a>
        </li>
      </ul>
    </footer>
  );
}
