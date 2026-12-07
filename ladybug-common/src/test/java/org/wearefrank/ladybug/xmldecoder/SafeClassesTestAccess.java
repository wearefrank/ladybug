package org.wearefrank.ladybug.xmldecoder;

/**
 * Gives unit tests access to package-private parts of {@link SafeClasses}. Lives in src/test, so production code
 * cannot use it to change {@link SafeClasses#challengeMethodInvocations}.
 */
public final class SafeClassesTestAccess {
	private SafeClassesTestAccess() {}

	public static void setChallengeMethodInvocations(boolean challengeMethodInvocations) {
		SafeClasses.challengeMethodInvocations = challengeMethodInvocations;
	}

	/**
	 * Applies the rules that {@link SafeClasses} uses for {@link org.wearefrank.ladybug.Report} and
	 * {@link org.wearefrank.ladybug.Checkpoint} to the given class, so that a test can check these rules on a class
	 * that, unlike Report and Checkpoint, has a superclass with bean properties.
	 */
	public static boolean isAllowedAsLadybugClass(Class<?> clazz, String methodName, Object... args) {
		return new SafeClasses.LadybugClass(clazz).isAllowed(methodName, args);
	}
}
