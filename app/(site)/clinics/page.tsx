import type { Metadata } from "next"
import Link from "next/link"
import { SiteIcon } from "@/components/site/site-icon"
import { SiteImage } from "@/components/site/site-image"
import { SiteShell } from "@/components/site/site-shell"

export const metadata: Metadata = {
  title: "Veterinary clinics | Pet10x",
  description: "A sample appointment schedule and visit record workflow for veterinary teams.",
}

export default function ClinicsPage() {
  return (
    <SiteShell>
      <section className="role-hero wrap">
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="cross" />
              For vet clinics
            </p>
            <h1>
              A clearer picture <em>between visits.</em>
            </h1>
            <p>
              Bring appointments and patient records together so your team can see who’s coming in and which details to
              share with families.
            </p>
          </div>
          <div className="actions">
            <Link className="button primary" href="/clinic">
              Open clinic portal
            </Link>
            <a className="textlink" href="#schedule">
              Explore a clinic day
            </a>
          </div>
        </div>
        <figure>
          <SiteImage eager className="scene" src="/site/scene-3.webp" alt="A kitten at the vet" />
          <figcaption>
            <SiteImage className="desk-art" src="/site/desk-4.webp" alt="" />
            <span>
              <small>Clinic example</small>Cleo · 11:30 am
            </span>
          </figcaption>
        </figure>
      </section>
      <div id="schedule">
        <section className="deck sample-deck">
          <div className="wrap space">
            <div className="headline">
              <p className="eyebrow">
                <SiteIcon name="calendar" />
                Appointment preview
              </p>
              <h2>
                Three visits on <em>today’s schedule.</em>
              </h2>
              <p>
                Select a time in this sample clinic day to see the patient, appointment type and records to prepare.
              </p>
            </div>
            <div className="switcher appointment-view" data-switch="">
              <div className="choices">
                <button data-change="pro-0" aria-pressed="true" aria-controls="pro-0">
                  <span>9:00 am</span>
                  <small>Pip · Routine visit</small>
                </button>
                <button data-change="pro-1" aria-pressed="false" aria-controls="pro-1">
                  <span>11:30 am</span>
                  <small>Cleo · New patient</small>
                </button>
                <button data-change="pro-2" aria-pressed="false" aria-controls="pro-2">
                  <span>2:15 pm</span>
                  <small>Milo · Follow-up</small>
                </button>
              </div>
              <div className="switch-output" aria-live="polite">
                <div className="switch-view" id="pro-0">
                  <div className="sample-card">
                    <div className="sample-line">
                      Cedar Grove Animal Clinic<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/pet-parent.webp" alt="" />
                      <div>
                        <h3>Pip</h3>
                        <p>Routine visit</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="clock" />
                        <span>Arrival</span>
                        <small>9:00 am</small>
                      </li>
                      <li>
                        <SiteIcon name="people" />
                        <span>Veterinarian</span>
                        <small>Dr. Chen</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Record</span>
                        <small>Visit summary</small>
                      </li>
                    </ul>
                    <div className="record-foot">Share visit notes with Pip’s family.</div>
                  </div>
                </div>
                <div className="switch-view" id="pro-1" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Cedar Grove Animal Clinic<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/cat-care.webp" alt="" />
                      <div>
                        <h3>Cleo</h3>
                        <p>New patient</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="clock" />
                        <span>Arrival</span>
                        <small>11:30 am</small>
                      </li>
                      <li>
                        <SiteIcon name="people" />
                        <span>Veterinarian</span>
                        <small>Dr. Wilson</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Record</span>
                        <small>Intake form</small>
                      </li>
                    </ul>
                    <div className="record-foot">Check the intake form with Cleo’s owner.</div>
                  </div>
                </div>
                <div className="switch-view" id="pro-2" hidden>
                  <div className="sample-card">
                    <div className="sample-line">
                      Cedar Grove Animal Clinic<small>Sample</small>
                    </div>
                    <div className="identity">
                      <SiteImage src="/site/milo.webp" alt="" />
                      <div>
                        <h3>Milo</h3>
                        <p>Follow-up</p>
                      </div>
                    </div>
                    <ul className="record-rows">
                      <li>
                        <SiteIcon name="clock" />
                        <span>Arrival</span>
                        <small>2:15 pm</small>
                      </li>
                      <li>
                        <SiteIcon name="people" />
                        <span>Veterinarian</span>
                        <small>Dr. Chen</small>
                      </li>
                      <li>
                        <SiteIcon name="file" />
                        <span>Record</span>
                        <small>Previous visit</small>
                      </li>
                    </ul>
                    <div className="record-foot">Review the notes from Milo’s previous visit.</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
      <section className="wrap feature-story space ">
        <figure>
          <SiteImage src="/site/cat-care.webp" alt="" />
        </figure>
        <div>
          <div className="headline">
            <p className="eyebrow">
              <SiteIcon name="grid" />
              Inside the clinic
            </p>
            <h2>
              From check-in <em>to the next visit.</em>
            </h2>
            <p>Keep the details of each appointment together.</p>
          </div>
          <div className="editorial-list">
            <div>
              <span>01</span>
              <div>
                <h3>Before the visit</h3>
                <p>Review the schedule, appointment details and any previous notes.</p>
              </div>
            </div>
            <div>
              <span>02</span>
              <div>
                <h3>At the desk</h3>
                <p>Keep estimates and billing alongside your practice information.</p>
              </div>
            </div>
            <div>
              <span>03</span>
              <div>
                <h3>After the appointment</h3>
                <p>Share relevant visit records with the owner and manage reminders.</p>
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
          <h2>For clinic teams.</h2>
          <Link className="textlink" href="/help">
            Visit the help centre
          </Link>
          <SiteImage src="/site/play-bow-dog.svg" alt="" />
        </div>
        <div className="faq">
          <details>
            <summary>
              Where do we access appointments?
              <SiteIcon name="down" />
            </summary>
            <p>
              Open the <Link href="/clinic">clinic portal</Link> with your practice account.
            </p>
          </details>
          <details>
            <summary>
              Can I try the schedule without an account?
              <SiteIcon name="down" />
            </summary>
            <p>The sample schedule on this page uses fictional appointments. Your practice records stay in the app.</p>
          </details>
          <details>
            <summary>
              Where should a pet parent sign in?
              <SiteIcon name="down" />
            </summary>
            <p>
              Pet parents can <Link href="/login">sign in here</Link> to open their own account.
            </p>
          </details>
        </div>
      </section>
      <section className="endcap wrap">
        <SiteImage className="desk-art" src="/site/desk-2.webp" alt="" />
        <div>
          <h2>Bring the team together.</h2>
          <p>Access your clinic account to manage the day’s visits.</p>
        </div>
        <Link className="button primary" href="/clinic">
          Open clinic portal
        </Link>
      </section>
    </SiteShell>
  )
}
