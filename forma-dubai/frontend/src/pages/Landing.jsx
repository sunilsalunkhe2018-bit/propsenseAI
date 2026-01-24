import React from 'react';
import { Link } from 'react-router-dom';
import { FileText, Shield, Clock, Users, CheckCircle, ArrowRight, Building2, Smartphone } from 'lucide-react';
import { Button } from '../../components/ui/button';

export default function FormaLanding() {
  const features = [
    {
      icon: <FileText className="w-8 h-8" />,
      title: "Document Preparation",
      description: "Organize all required documents including Title Deed, Emirates ID, and NOC in one place"
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "E-Signature",
      description: "Collect legally binding electronic signatures from property owners"
    },
    {
      icon: <Clock className="w-8 h-8" />,
      title: "Workflow Tracking",
      description: "Track every stage from preparation to DLD submission and owner approval"
    },
    {
      icon: <Users className="w-8 h-8" />,
      title: "Owner Portal",
      description: "Dedicated portal for property owners to review and approve requests"
    }
  ];

  const steps = [
    { step: 1, title: "Prepare Documents", desc: "Upload property details and required documents" },
    { step: 2, title: "Generate NOC", desc: "Create and sign No Objection Certificate" },
    { step: 3, title: "Submit to DLD", desc: "Use our guided workflow to submit via DLD portal" },
    { step: 4, title: "Track Approval", desc: "Monitor owner approval and contract status" }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-900 via-slate-800 to-slate-900">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-slate-900/80 backdrop-blur-lg border-b border-slate-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
                <FileText className="w-6 h-6 text-white" />
              </div>
              <span className="text-xl font-bold text-white">Form A Dubai</span>
            </div>
            <div className="flex items-center gap-4">
              <Link to="/forma/login">
                <Button variant="ghost" className="text-slate-300 hover:text-white">
                  Login
                </Button>
              </Link>
              <Link to="/forma/register">
                <Button className="bg-emerald-500 hover:bg-emerald-600 text-white">
                  Get Started
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="pt-32 pb-20 px-4">
        <div className="max-w-7xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 rounded-full px-4 py-2 mb-8">
            <Building2 className="w-4 h-4 text-emerald-400" />
            <span className="text-emerald-400 text-sm font-medium">Dubai Real Estate Brokers</span>
          </div>
          
          <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold text-white mb-6 leading-tight">
            Streamline Your<br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">
              Form A Applications
            </span>
          </h1>
          
          <p className="text-lg sm:text-xl text-slate-400 max-w-3xl mx-auto mb-10">
            The complete platform for Dubai brokers to prepare, manage, and track Form A 
            authorization contracts with property owners. Seamlessly integrate with DLD portal.
          </p>
          
          <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
            <Link to="/forma/register">
              <Button size="lg" className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-6 text-lg">
                Start Free Trial
                <ArrowRight className="w-5 h-5 ml-2" />
              </Button>
            </Link>
            <Link to="/forma/owner/login">
              <Button size="lg" variant="outline" className="border-slate-600 text-slate-300 hover:bg-slate-800 px-8 py-6 text-lg">
                Owner Portal
              </Button>
            </Link>
          </div>

          {/* Trust badges */}
          <div className="mt-16 flex flex-wrap items-center justify-center gap-8 text-slate-500">
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              <span>DLD Compliant</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              <span>Secure E-Signatures</span>
            </div>
            <div className="flex items-center gap-2">
              <CheckCircle className="w-5 h-5 text-emerald-500" />
              <span>WhatsApp Integration</span>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 bg-slate-800/50">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Everything You Need
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              A complete toolkit for managing Form A applications from start to finish
            </p>
          </div>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div 
                key={index}
                className="bg-slate-800/50 border border-slate-700 rounded-xl p-6 hover:border-emerald-500/50 transition-all"
              >
                <div className="w-14 h-14 bg-emerald-500/10 rounded-lg flex items-center justify-center text-emerald-400 mb-4">
                  {feature.icon}
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">{feature.title}</h3>
                <p className="text-slate-400 text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              How It Works
            </h2>
            <p className="text-slate-400 max-w-2xl mx-auto">
              A simple 4-step process that mirrors the DLD workflow
            </p>
          </div>
          
          <div className="grid md:grid-cols-4 gap-8">
            {steps.map((item, index) => (
              <div key={index} className="relative">
                <div className="text-center">
                  <div className="w-16 h-16 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                    {item.step}
                  </div>
                  <h3 className="text-lg font-semibold text-white mb-2">{item.title}</h3>
                  <p className="text-slate-400 text-sm">{item.desc}</p>
                </div>
                {index < 3 && (
                  <div className="hidden md:block absolute top-8 left-[60%] w-[80%] h-0.5 bg-gradient-to-r from-emerald-500/50 to-transparent" />
                )}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section className="py-20 px-4 bg-slate-800/50">
        <div className="max-w-4xl mx-auto">
          <div className="text-center mb-16">
            <h2 className="text-3xl sm:text-4xl font-bold text-white mb-4">
              Simple Pricing
            </h2>
            <p className="text-slate-400">
              Pay only for what you use. No monthly fees.
            </p>
          </div>
          
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 rounded-2xl p-8 md:p-12">
            <div className="flex flex-col md:flex-row items-center justify-between gap-8">
              <div>
                <div className="text-emerald-400 font-medium mb-2">Pay Per Application</div>
                <div className="text-5xl font-bold text-white mb-2">
                  AED 50
                  <span className="text-xl font-normal text-slate-400"> / application</span>
                </div>
                <ul className="space-y-2 mt-6">
                  <li className="flex items-center gap-2 text-slate-300">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    Unlimited document uploads
                  </li>
                  <li className="flex items-center gap-2 text-slate-300">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    E-signature included
                  </li>
                  <li className="flex items-center gap-2 text-slate-300">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    WhatsApp notifications
                  </li>
                  <li className="flex items-center gap-2 text-slate-300">
                    <CheckCircle className="w-5 h-5 text-emerald-500" />
                    Owner portal access
                  </li>
                </ul>
              </div>
              <div className="text-center">
                <Link to="/forma/register">
                  <Button size="lg" className="bg-emerald-500 hover:bg-emerald-600 text-white px-8">
                    Get Started Free
                  </Button>
                </Link>
                <p className="text-slate-500 text-sm mt-3">First application free</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-gradient-to-r from-emerald-500/20 to-teal-500/20 border border-emerald-500/30 rounded-2xl p-8 md:p-12">
            <Smartphone className="w-12 h-12 text-emerald-400 mx-auto mb-6" />
            <h2 className="text-2xl sm:text-3xl font-bold text-white mb-4">
              Ready to Simplify Your Workflow?
            </h2>
            <p className="text-slate-400 mb-8 max-w-xl mx-auto">
              Join hundreds of Dubai brokers who are saving time and closing deals faster with Form A Dubai.
            </p>
            <Link to="/forma/register">
              <Button size="lg" className="bg-emerald-500 hover:bg-emerald-600 text-white px-8">
                Create Free Account
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 px-4 border-t border-slate-800">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-400 to-teal-500 rounded-lg flex items-center justify-center">
              <FileText className="w-4 h-4 text-white" />
            </div>
            <span className="text-white font-semibold">Form A Dubai</span>
          </div>
          <div className="text-slate-500 text-sm">
            © 2025 Form A Dubai. A PropertySense Product.
          </div>
          <div className="flex items-center gap-6 text-slate-400 text-sm">
            <a href="#" className="hover:text-white">Privacy</a>
            <a href="#" className="hover:text-white">Terms</a>
            <a href="#" className="hover:text-white">Support</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
