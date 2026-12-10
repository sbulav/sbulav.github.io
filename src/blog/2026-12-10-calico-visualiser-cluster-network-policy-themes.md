---
title: "Calico Policy Visualiser: ClusterNetworkPolicy and Themes"
date: 2026-12-10
categories:
  - kubernetes
tags:
  - kubernetes
  - calico
  - networkpolicy
comments: true
---

When you work with complex network policies, it is sometimes hard to
understand what is going on. In February I wrote about the
[Calico Policy Visualiser](https://sbulav.github.io/kubernetes/calico-policy-visualiser/),
a tool I built to turn policy YAML into a graph and a plain-English
explanation. Since then it has proved itself as a useful tool, at least for me.

I also see that other people use it. When I search Google for a way to
visualise Calico network policies, it is the first link. The code is open:
[the repository](https://github.com/sbulav/calico-policy-visualiser) is public
under the MIT license, and you can deploy it yourself.

So I added a few improvements.

## ClusterNetworkPolicy

`ClusterNetworkPolicy` is the cluster-wide policy developed by the Kubernetes
community in the [Network Policy API](https://network-policy-api.sigs.k8s.io/)
project. It replaces the earlier `AdminNetworkPolicy` and
`BaselineAdminNetworkPolicy` with a single resource. The `tier` field says
when a policy is evaluated: `Admin` before the namespaced `NetworkPolicy`,
`Baseline` after it. Each policy has a priority, and each rule has one of
three actions: `Accept`, `Deny` or `Pass`.

I think it is a good overall improvement over the classic `NetworkPolicy`,
which is namespaced and can only allow traffic. In November the API graduated
to `v1beta1`, so now it can actually be used.

Right now it doesn't have the full power of Cilium or Calico network policies.
There is no `Log` action and there are no L7 rules, for example.
I think in the long run it can replace CNI-specific policies.

## Filtering by FQDN

Among the cool features there is one that Calico network policies don't have:
the ability to filter egress traffic by domain name.

```yaml
  egress:
    - name: allow-external-apis
      action: Accept
      to:
        - domainNames:
            - api.github.com
            - "*.amazonaws.com"
            - api.example.org
```

In Calico, policies with domain names exist only in Calico Enterprise and
Calico Cloud. For those of us on Calico Open Source, this is the most awaited
feature, and it may well be the one that forces us to migrate to
`ClusterNetworkPolicy`.

There is a catch. `domainNames` is still in the experimental channel of the
API, even at `v1beta1`, so it works only where the CNI implements it. Calico
3.33 bundles the standard-channel CRD from the older v0.2.0 release of the
API. That CRD has no `domainNames` and serves only `v1alpha2`. The
[request](https://github.com/projectcalico/calico/issues/12821) to make the
experimental channel an install option is still open.

The rules for the field are short: `domainNames` is an egress peer, it works
only with the `Accept` action, and one peer holds up to 25 names.

## ClusterNetworkPolicy in the visualiser

The visualiser now reads `ClusterNetworkPolicy` next to the Calico
`NetworkPolicy` and `GlobalNetworkPolicy`. Paste the YAML and you get the same
graph and explanation as for a Calico policy. The explanation says where the
tier sits relative to `NetworkPolicy`, and you get a warning if a rule uses
`domainNames` with an action other than `Accept`.

![A v1beta1 ClusterNetworkPolicy in the Calico Policy Visualiser, Ember theme](../assets/images/calico-policy-visualiser-02.png)

Both API versions work: `policy.networking.k8s.io/v1alpha2`, which is what
Calico serves today, and `v1beta1`. The schemas are identical, so the only
thing you change is the `apiVersion` line. If you want something to start
with, the Examples dialog has a "Kubernetes ClusterNetworkPolicy" category.

The Cilium [Network Policy Editor](https://editor.networkpolicy.io/) added
support for `ClusterNetworkPolicy` too. At the time of writing it draws a
`v1beta1` policy, but warns that the apiVersion isn't recognized and some
fields may not be fully supported. Use whatever tool you like to troubleshoot
your network policies.

## Themes

The second improvement is about looks. The header now has a Settings menu
with a theme picker: Midnight (the original look), Light, Ember, Dracula, Nord
and Catppuccin. The choice is saved in your browser. If you never picked a
theme, the visualiser follows the light or dark preference of your OS.

The screenshot above uses Ember, with the picker open in the top right corner.

This one is personal. I just can't use the Cilium editor because of its white
theme. Now you can pick whatever suits you.

A few smaller things landed along the way. The panel dividers and rule cards
work from the keyboard. And a shared `?url=` link no longer fetches the policy
on its own: the visualiser shows the URL and fetches it only after you
confirm.

## Conclusion

Use my visualiser, the Cilium editor, or plain `kubectl` and patience. The
tool matters less than the habit: check what your policies actually allow, and
make sure your Kubernetes clusters are safe.

The visualiser lives at
[sbulav.github.io/calico-visualiser](https://sbulav.github.io/calico-visualiser/).
If something is missing, open an issue in
[the repository](https://github.com/sbulav/calico-policy-visualiser).
