import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Pet10x AI assistant | Pet10x",
  description: "Ask sample questions and trace the answer to Milo’s records.",
}

export default function AiPage() {
  return (
    <SiteShell>
      <section className="answer-block dedicated" id="ask">
        <div className="wrap answer-inner">
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="spark" />
              Pet10x AI
            </p>
            <h1>
              Ask about <em>Milo’s records.</em>
            </h1>
            <p>Pick a question, then open the source to see the note behind the answer.</p>
          </div>
          <div className="switcher answer-switch" data-switch="">
            <div className="choices">
              <button data-change="answer-0" aria-pressed="true" aria-controls="answer-0">
                <span>When was Milo’s last vaccination?</span>
              </button>
              <button data-change="answer-1" aria-pressed="false" aria-controls="answer-1">
                <span>Which vet did Milo see?</span>
              </button>
              <button data-change="answer-2" aria-pressed="false" aria-controls="answer-2">
                <span>What should I bring next time?</span>
              </button>
            </div>
            <div className="switch-output" aria-live="polite">
              <div className="switch-view" id="answer-0">
                <div className="media-slot" data-slot="pet-ai-record">
                  <div className="ai-answer">
                    <div className="from">
                      <SiteImage src="/site/milo.webp" alt="" />
                      Milo’s profile <small>Example</small>
                    </div>
                    <div className="bubble">When was Milo’s last vaccination?</div>
                    <div className="response">
                      <SiteIcon name="spark" />
                      <span>
                        Milo’s vaccination record shows <mark>12 May</mark>.
                      </span>
                    </div>
                    <details>
                      <summary>
                        <SiteIcon name="file" />
                        Vaccination record
                        <SiteIcon name="down" />
                      </summary>
                      <p>Milo · Vaccination given 12 May at Cedar Grove Animal Clinic.</p>
                    </details>
                  </div>
                </div>
              </div>
              <div className="switch-view" id="answer-1" hidden>
                <div className="ai-answer">
                  <div className="from">
                    <SiteImage src="/site/milo.webp" alt="" />
                    Milo’s profile <small>Example</small>
                  </div>
                  <div className="bubble">Which vet did Milo see?</div>
                  <div className="response">
                    <SiteIcon name="spark" />
                    <span>
                      Milo saw <mark>Dr. Chen</mark> at Cedar Grove Animal Clinic on 12 May.
                    </span>
                  </div>
                  <details>
                    <summary>
                      <SiteIcon name="file" />
                      Visit summary
                      <SiteIcon name="down" />
                    </summary>
                    <p>Attending vet · Dr. Chen. Patient · Milo. Cedar Grove Animal Clinic, 12 May.</p>
                  </details>
                </div>
              </div>
              <div className="switch-view" id="answer-2" hidden>
                <div className="ai-answer">
                  <div className="from">
                    <SiteImage src="/site/milo.webp" alt="" />
                    Milo’s profile <small>Example</small>
                  </div>
                  <div className="bubble">What should I bring next time?</div>
                  <div className="response">
                    <SiteIcon name="spark" />
                    <span>
                      Bring Milo’s <mark>vaccination booklet</mark> and a list of his current foods.
                    </span>
                  </div>
                  <details>
                    <summary>
                      <SiteIcon name="file" />
                      Visit notes
                      <SiteIcon name="down" />
                    </summary>
                    <p>For the next visit, please bring Milo’s vaccination booklet and a current food list.</p>
                  </details>
                </div>
              </div>
            </div>
          </div>
          <Link className="textlink" href="/login">
            Open Pet10x
          </Link>
          <SiteImage className="ai-dog" src="/site/ziggy.webp" alt="" />
        </div>
      </section>
      <section className="wrap feature-story space flip">
        <figure>
          <SiteImage src="/site/kitchen.webp" alt="" />
        </figure>
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              Behind the answer
            </p>
            <h2>
              Start with what’s <em>on file.</em>
            </h2>
            <p>When a question is about your pet, details from their own records matter.</p>
          </div>
          <div className="editorial-list">
            <div>
              <span>01</span>
              <div>
                <h3>Keep the record current</h3>
                <p>Save visit notes and vaccination records with the right pet.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>Ask for one detail</h3>
                <p>Try a specific question such as “Which clinic did Milo visit in May?”</p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>Check the source</h3>
                <p>Compare the answer with the original document before sharing it or updating a form.</p>
              </div>
            </div>
          </div>
        </div>
      </section>
      <Link className="companion wrap" href="/guides/vet-visit">
        <SiteImage src="/site/kitchen.webp" alt="" />
        <div>
          <small>Field guide · Pet parents</small>
          <h2>Before your next vet visit</h2>
          <p>Bring the right records and make time for the questions that matter.</p>
        </div>
        <span className="textlink">Open checklist</span>
      </Link>
      <section className="wrap questions space">
        <div>
          <p className="eyebrow">
            <SiteIcon name="mail" />
            Common questions
          </p>
          <h2>Using Pet10x AI.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              Can I try it here?
              <SiteIcon name="down" />
            </summary>
            <p>
              Yes. Choose a sample question above to see a prepared response based on Milo’s example records. Sign in
              for your own pet.
            </p>
          </details>
          <details>
            <summary>
              What if the record is missing?
              <SiteIcon name="down" />
            </summary>
            <p>
              Check the pet profile for the original document. Ask your clinic to confirm any missing or outdated
              details.
            </p>
          </details>
          <details>
            <summary>
              Can it diagnose my pet?
              <SiteIcon name="down" />
            </summary>
            <p>
              Use the assistant to look up information and prepare questions. Your veterinarian is the right person for
              diagnosis and treatment.
            </p>
          </details>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-4.webp" alt="" />
        <div>
          <h2>Ready to ask about your own pet?</h2>
          <p>Open your account and check your pet’s profile.</p>
        </div>
        <Link className="button primary" href="/login">
          Sign in
        </Link>
      </section>
    </SiteShell>
  )
}
