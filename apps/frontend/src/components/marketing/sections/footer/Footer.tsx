import Link from 'next/link';

export function Footer(): React.JSX.Element {
  return (
    <footer className="border-t bg-background">
      <div className="mx-auto flex max-w-7xl flex-col gap-10 px-6 py-16 lg:flex-row lg:justify-between">
        <div className="max-w-sm">
          <h3 className="text-2xl font-bold">UltraLink</h3>

          <p className="mt-4 text-muted-foreground leading-7">
            Building the future of ultrasound imaging, AI-assisted diagnostics and clinical
            collaboration.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-12 md:grid-cols-3">
          <div>
            <h4 className="font-semibold">Product</h4>

            <ul className="mt-4 space-y-3 text-muted-foreground">
              <li>
                <Link href="#">Platform</Link>
              </li>
              <li>
                <Link href="#">Workflow</Link>
              </li>
              <li>
                <Link href="#">Roadmap</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold">Company</h4>

            <ul className="mt-4 space-y-3 text-muted-foreground">
              <li>
                <Link href="#">About</Link>
              </li>
              <li>
                <Link href="#">Contact</Link>
              </li>
              <li>
                <Link href="#">Careers</Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold">Resources</h4>

            <ul className="mt-4 space-y-3 text-muted-foreground">
              <li>
                <Link href="#">Documentation</Link>
              </li>
              <li>
                <Link href="#">Privacy</Link>
              </li>
              <li>
                <Link href="#">Terms</Link>
              </li>
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} UltraLink. All rights reserved.
      </div>
    </footer>
  );
}
