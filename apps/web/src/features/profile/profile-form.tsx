"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { profileUpdateSchema } from "@cyberx/api-contracts";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { Alert } from "@/components/ui/alert";
import { updateProfileAction } from "@/lib/auth/actions";
import { useAction } from "@/lib/use-action";

export interface ProfileFormValues {
  display_name: string;
  username: string;
  headline: string;
  bio: string;
  website_url: string;
  country: string;
  timezone: string;
}

export function ProfileForm({ initial }: { initial: ProfileFormValues }) {
  const { pending, result, run } = useAction();
  const form = useForm<ProfileFormValues>({
    defaultValues: initial,
    resolver: zodResolver(profileUpdateSchema) as never,
    mode: "onBlur",
  });

  function onSubmit(values: ProfileFormValues) {
    const data = new FormData();
    data.set("display_name", values.display_name);
    data.set("headline", values.headline);
    data.set("bio", values.bio);
    data.set("website_url", values.website_url);
    data.set("country", values.country.toUpperCase());
    data.set("timezone", values.timezone);
    run(updateProfileAction, data);
  }

  return (
    <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-5" noValidate>
      {result?.ok ? <Alert tone="success">{result.message}</Alert> : null}
      {result && !result.ok ? <Alert tone="error">{result.error}</Alert> : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Display name"
          required
          error={(form.formState.errors as Record<string, { message?: string }>).display_name?.message}
          {...form.register("display_name")}
        />
        <Input label="Username" readOnly disabled hint="Usernames are fixed for now." {...form.register("username")} />
      </div>

      <Input
        label="Headline"
        placeholder="Security analyst focused on detection engineering"
        hint="Up to 120 characters."
        error={(form.formState.errors as Record<string, { message?: string }>).headline?.message}
        {...form.register("headline")}
      />

      <Textarea
        label="Bio"
        rows={5}
        placeholder="What are you working on, and what do you want to learn?"
        hint="Up to 500 characters."
        error={(form.formState.errors as Record<string, { message?: string }>).bio?.message}
        {...form.register("bio")}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Input
          label="Website"
          placeholder="https://your-site.dev"
          error={(form.formState.errors as Record<string, { message?: string }>).website_url?.message}
          {...form.register("website_url")}
        />
        <Input
          label="Country"
          placeholder="MW"
          maxLength={2}
          hint="Two letter ISO code."
          error={(form.formState.errors as Record<string, { message?: string }>).country?.message}
          {...form.register("country")}
        />
      </div>

      <Input
        label="Timezone"
        hint="IANA timezone, used for schedules and reminders."
        error={(form.formState.errors as Record<string, { message?: string }>).timezone?.message}
        {...form.register("timezone")}
      />

      <Button type="submit" loading={pending}>
        Save profile
      </Button>
    </form>
  );
}
