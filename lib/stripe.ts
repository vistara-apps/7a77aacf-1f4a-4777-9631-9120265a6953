import Stripe from 'stripe';
import { loadStripe } from '@stripe/stripe-js';
import { SubscriptionTier } from '@/types';

// Server-side Stripe instance
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2023-10-16',
});

// Client-side Stripe instance
const stripePromise = loadStripe(process.env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY!);

export { stripe, stripePromise };

// Subscription tiers configuration
export const SUBSCRIPTION_TIERS: SubscriptionTier[] = [
  {
    id: 'free',
    name: 'Free',
    price: 0,
    interval: 'month',
    features: [
      '5 quotes per month',
      'Basic AI analysis',
      'Standard templates',
      'Email support'
    ],
    quotesPerMonth: 5,
    stripePriceId: '', // No Stripe price for free tier
  },
  {
    id: 'pro',
    name: 'Pro',
    price: 29,
    interval: 'month',
    features: [
      'Unlimited quotes',
      'Advanced AI analysis',
      'Custom branding',
      'Premium templates',
      'Priority support',
      'PDF export',
      'IPFS storage'
    ],
    quotesPerMonth: 'unlimited',
    stripePriceId: process.env.STRIPE_PRO_PRICE_ID || 'price_pro_monthly',
  },
  {
    id: 'enterprise',
    name: 'Enterprise',
    price: 99,
    interval: 'month',
    features: [
      'Everything in Pro',
      'Team collaboration',
      'API access',
      'Custom integrations',
      'Dedicated support',
      'Advanced analytics',
      'White-label options'
    ],
    quotesPerMonth: 'unlimited',
    stripePriceId: process.env.STRIPE_ENTERPRISE_PRICE_ID || 'price_enterprise_monthly',
  },
];

/**
 * Creates a Stripe checkout session for subscription
 */
export async function createCheckoutSession(
  priceId: string,
  userId: string,
  successUrl: string,
  cancelUrl: string
): Promise<Stripe.Checkout.Session> {
  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      payment_method_types: ['card'],
      line_items: [
        {
          price: priceId,
          quantity: 1,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: userId,
      metadata: {
        userId,
      },
      allow_promotion_codes: true,
      billing_address_collection: 'required',
      customer_email: undefined, // Will be filled by Stripe Checkout
    });

    return session;
  } catch (error) {
    console.error('Error creating checkout session:', error);
    throw error;
  }
}

/**
 * Creates a one-time payment session for pay-per-quote
 */
export async function createPayPerQuoteSession(
  userId: string,
  quoteCount: number,
  successUrl: string,
  cancelUrl: string
): Promise<Stripe.Checkout.Session> {
  const pricePerQuote = 5; // $5 per quote
  const totalAmount = quoteCount * pricePerQuote * 100; // Convert to cents

  try {
    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      payment_method_types: ['card'],
      line_items: [
        {
          price_data: {
            currency: 'usd',
            product_data: {
              name: `PhotoQuote Credits (${quoteCount} quotes)`,
              description: `Pay-per-quote credits for PhotoQuote analysis`,
            },
            unit_amount: pricePerQuote * 100,
          },
          quantity: quoteCount,
        },
      ],
      success_url: successUrl,
      cancel_url: cancelUrl,
      client_reference_id: userId,
      metadata: {
        userId,
        quoteCount: quoteCount.toString(),
        type: 'pay_per_quote',
      },
    });

    return session;
  } catch (error) {
    console.error('Error creating pay-per-quote session:', error);
    throw error;
  }
}

/**
 * Retrieves customer's subscription information
 */
export async function getCustomerSubscription(customerId: string): Promise<Stripe.Subscription | null> {
  try {
    const subscriptions = await stripe.subscriptions.list({
      customer: customerId,
      status: 'active',
      limit: 1,
    });

    return subscriptions.data[0] || null;
  } catch (error) {
    console.error('Error retrieving subscription:', error);
    return null;
  }
}

/**
 * Creates a customer portal session for subscription management
 */
export async function createPortalSession(
  customerId: string,
  returnUrl: string
): Promise<Stripe.BillingPortal.Session> {
  try {
    const session = await stripe.billingPortal.sessions.create({
      customer: customerId,
      return_url: returnUrl,
    });

    return session;
  } catch (error) {
    console.error('Error creating portal session:', error);
    throw error;
  }
}

/**
 * Handles webhook events from Stripe
 */
export async function handleWebhookEvent(
  body: string,
  signature: string
): Promise<Stripe.Event> {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!;

  try {
    const event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    return event;
  } catch (error) {
    console.error('Webhook signature verification failed:', error);
    throw error;
  }
}

/**
 * Processes subscription events
 */
export async function processSubscriptionEvent(event: Stripe.Event) {
  switch (event.type) {
    case 'checkout.session.completed':
      const session = event.data.object as Stripe.Checkout.Session;
      await handleCheckoutCompleted(session);
      break;

    case 'customer.subscription.created':
    case 'customer.subscription.updated':
      const subscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionChange(subscription);
      break;

    case 'customer.subscription.deleted':
      const deletedSubscription = event.data.object as Stripe.Subscription;
      await handleSubscriptionCanceled(deletedSubscription);
      break;

    case 'invoice.payment_succeeded':
      const invoice = event.data.object as Stripe.Invoice;
      await handlePaymentSucceeded(invoice);
      break;

    case 'invoice.payment_failed':
      const failedInvoice = event.data.object as Stripe.Invoice;
      await handlePaymentFailed(failedInvoice);
      break;

    default:
      console.log(`Unhandled event type: ${event.type}`);
  }
}

async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  const userId = session.client_reference_id;
  const metadata = session.metadata;

  if (metadata?.type === 'pay_per_quote') {
    // Handle pay-per-quote purchase
    const quoteCount = parseInt(metadata.quoteCount || '0');
    // Update user's quote credits in database
    console.log(`Adding ${quoteCount} quote credits for user ${userId}`);
  } else {
    // Handle subscription
    console.log(`Subscription checkout completed for user ${userId}`);
  }
}

async function handleSubscriptionChange(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  const status = subscription.status;
  const priceId = subscription.items.data[0]?.price.id;

  // Find the subscription tier based on price ID
  const tier = SUBSCRIPTION_TIERS.find(t => t.stripePriceId === priceId);
  
  console.log(`Subscription ${subscription.id} ${status} for customer ${customerId}`);
  console.log(`Tier: ${tier?.name || 'Unknown'}`);

  // Update user's subscription in database
  // This would typically involve updating the user record in Supabase
}

async function handleSubscriptionCanceled(subscription: Stripe.Subscription) {
  const customerId = subscription.customer as string;
  
  console.log(`Subscription canceled for customer ${customerId}`);
  
  // Update user to free tier in database
}

async function handlePaymentSucceeded(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  
  console.log(`Payment succeeded for customer ${customerId}`);
  
  // Update payment status, send confirmation email, etc.
}

async function handlePaymentFailed(invoice: Stripe.Invoice) {
  const customerId = invoice.customer as string;
  
  console.log(`Payment failed for customer ${customerId}`);
  
  // Handle failed payment - send notification, update status, etc.
}

/**
 * Gets the subscription tier for a given price ID
 */
export function getSubscriptionTierByPriceId(priceId: string): SubscriptionTier | null {
  return SUBSCRIPTION_TIERS.find(tier => tier.stripePriceId === priceId) || null;
}

/**
 * Checks if user has reached their quote limit
 */
export function hasReachedQuoteLimit(
  currentQuoteCount: number,
  subscriptionTier: string
): boolean {
  const tier = SUBSCRIPTION_TIERS.find(t => t.id === subscriptionTier);
  if (!tier) return true;
  
  if (tier.quotesPerMonth === 'unlimited') return false;
  
  return currentQuoteCount >= (tier.quotesPerMonth as number);
}
